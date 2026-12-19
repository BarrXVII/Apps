// Finestre del gioco di ruolo: dialogo con gli NPC, Grimorio delle tecniche e Diario con la mappa.
import { TECHNIQUES, equippedPair, heroById } from '../game/heroes';
import { GRIMOIRE_COST, NPCS, QUESTS, active, goal, learn, xpToNext, FAME_CAP, type Choice, type QuestDef, type Talk } from '../game/quests';
import type { Profile } from '../game/save';
import { play } from '../audio';
import { coinIcon, h } from './dom';
import { MERCHANT_TECHS, type Offer, type ShopDef } from '../game/shops';
import { UNIQUE_BY_ID } from '../game/uniques';

// ───────────────────────── dialogo ─────────────────────────

function rewardLine(q: QuestDef) {
  const r = q.reward;
  return h(
    'p',
    { class: 'dlg-reward' },
    h('span', null, `${r.xp} XP`),
    h('span', null, coinIcon(), ` ${r.coins}`),
    r.points ? h('span', null, `+${r.points} punt${r.points > 1 ? 'i' : 'o'} abilità`) : null,
    r.pack ? h('span', null, 'una busta') : null,
    r.potions ? h('span', null, `${r.potions} pozion${r.potions > 1 ? 'i' : 'e'}`) : null,
  );
}

/**
 * Riquadro del dialogo in basso, largo come lo schermo orizzontale. Il testo compare a macchina
 * da scrivere (un tocco lo completa); le scelte si toccano o si premono con 1-4. Esc chiude.
 */
export function dialogueBox(parent: HTMLElement, t: Talk, onChoice: (c: Choice) => void): () => void {
  const text = h('p', { class: 'dlg-text' });
  const choices = h('div', { class: 'dlg-choices' });
  let done = false;
  const close = () => {
    if (done) return;
    done = true;
    window.removeEventListener('keydown', onKey, true);
    box.remove();
  };
  const pick = (c: Choice) => {
    play('tap');
    close();
    onChoice(c);
  };
  t.choices.forEach((c, i) => {
    const kind = c.kind === 'accetta' || c.kind === 'consegna' ? ' primary' : c.kind === 'chiudi' ? ' ghost' : '';
    choices.append(h('button', { class: `btn${kind}`, type: 'button', onclick: () => pick(c) }, h('span', { class: 'dlg-key' }, String(i + 1)), c.label));
  });
  const box = h(
    'div',
    { class: 'dlg-back' },
    h(
      'div',
      { class: 'dlg', role: 'dialog', 'aria-label': `${t.npc.name}, ${t.npc.title}` },
      h('div', { class: 'dlg-head' }, h('b', null, t.npc.name), h('span', null, t.npc.title), t.quest ? h('em', { class: t.quest.main ? 'main' : '' }, t.quest.main ? `★ ${t.quest.title}` : t.quest.title) : null),
      text,
      t.quest && t.choices.some((c) => c.kind === 'accetta' || c.kind === 'consegna') ? rewardLine(t.quest) : null,
      choices,
    ),
  );
  // macchina da scrivere: veloce, e un tocco mostra tutto
  let i = 0;
  const full = t.text;
  const timer = window.setInterval(() => {
    i = Math.min(full.length, i + 2);
    text.textContent = full.slice(0, i);
    if (i >= full.length) window.clearInterval(timer);
  }, 16);
  text.addEventListener('click', () => {
    i = full.length;
    text.textContent = full;
  });
  const onKey = (e: KeyboardEvent) => {
    const n = Number(e.key);
    if (n >= 1 && n <= t.choices.length) {
      e.preventDefault();
      e.stopPropagation();
      pick(t.choices[n - 1]);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      const bye = t.choices.find((c) => c.kind === 'chiudi');
      if (bye) pick(bye);
      else close();
    } else if (e.key === 'f' || e.key === 'F' || e.key === ' ') {
      // il tasto per parlare non deve riaprire subito il dialogo
      e.preventDefault();
      e.stopPropagation();
      i = full.length;
      text.textContent = full;
    }
  };
  window.addEventListener('keydown', onKey, true);
  parent.append(box);
  (choices.querySelector('button') as HTMLButtonElement | null)?.focus({ preventScroll: true });
  return close;
}

// ───────────────────────── Grimorio ─────────────────────────

export interface GrimoireHooks {
  save(): void;
  toast(text: string): void;
  /** chiamata dopo ogni tecnica imparata o assegnata */
  onChange?(): void;
  /** eroe in campo: se c'è, le tecniche imparate si assegnano subito ai suoi tasti */
  heroId?: string;
  onClose?(): void;
}

/** Le tecniche si comprano con i punti abilità e da quel momento le può usare ogni eroe. */
export function grimoireDialog(parent: HTMLElement, p: Profile, hooks: GrimoireHooks) {
  const close = () => {
    box.remove();
    hooks.onClose?.();
  };
  const list = h('div', { class: 'grim-list' });
  const pts = h('b', { class: 'grim-points' });
  const equipRow = (id: string) => {
    const hid = hooks.heroId;
    const o = hid ? p.heroes[hid] : undefined;
    if (!hid || !o) return null;
    // la tecnica unica di un altro eroe non si assegna a quello in campo
    if (UNIQUE_BY_ID[id] && UNIQUE_BY_ID[id].hero !== hid) return h('small', { class: 'ab-note' }, `Solo per ${heroById(UNIQUE_BY_ID[id].hero).name}`);
    const def = heroById(hid);
    const [a1, a2] = equippedPair(def, o.level, o.skill, o.skill2, p.grimoire);
    const set = (slot: 1 | 2) => {
      if (slot === 1) {
        if (a2?.id === id) o.skill2 = a1.id;
        o.skill = id;
      } else {
        if (a1.id === id) o.skill = a2?.id;
        o.skill2 = id;
      }
      play('tap');
      hooks.save();
      render();
      hooks.onChange?.();
    };
    return h(
      'div',
      { class: 'ab-assign' },
      h('small', null, `${def.name}:`),
      h('button', { class: `btn tiny${a1.id === id ? ' primary' : ''}`, type: 'button', onclick: () => set(1) }, 'Tasto 1'),
      h('button', { class: `btn tiny${a2?.id === id ? ' primary' : ''}`, type: 'button', onclick: () => set(2) }, 'Tasto 2'),
    );
  };
  const render = () => {
    pts.textContent = `${p.points} punt${p.points === 1 ? 'o' : 'i'} abilità`;
    list.textContent = '';
    // le tecniche uniche dei mercanti, una volta comprate, si assegnano da qui come le altre
    const merchant = p.grimoire
      .filter((id) => MERCHANT_TECHS.has(id) || UNIQUE_BY_ID[id])
      // prima le uniche dell'eroe in campo
      .sort((a, b) => Number(UNIQUE_BY_ID[b]?.hero === hooks.heroId) - Number(UNIQUE_BY_ID[a]?.hero === hooks.heroId))
      .map((id) => [id, 0] as [string, number]);
    for (const [id, cost] of [...merchant, ...Object.entries(GRIMOIRE_COST)]) {
      const a = TECHNIQUES[id];
      if (!a) continue;
      const known = p.grimoire.includes(id);
      const can = !known && p.points >= cost;
      list.append(
        h(
          'div',
          { class: `ability tech${known ? ' on' : ''}${can || known ? '' : ' locked'}` },
          h('span', { class: 'ab-kind skill' }, UNIQUE_BY_ID[id] ? `Unica di ${heroById(UNIQUE_BY_ID[id].hero).name}` : MERCHANT_TECHS.has(id) ? 'Unica · dal mercante' : known ? 'Imparata' : `${cost} punt${cost === 1 ? 'o' : 'i'}`),
          h('b', null, a.name),
          h('small', null, `ricarica ${a.cost} s`),
          h('p', null, a.desc),
          known
            ? equipRow(id)
            : h(
                'button',
                {
                  class: `btn tiny${can ? ' primary' : ''}`,
                  type: 'button',
                  disabled: !can,
                  onclick: () => {
                    if (!learn(p, id)) return;
                    play('altare');
                    hooks.save();
                    hooks.toast(hooks.heroId ? `Hai imparato ${a.name}! Assegnala a un tasto qui sotto.` : `Hai imparato ${a.name}! Assegnala a un tasto dalla scheda dell’eroe.`);
                    render();
                    hooks.onChange?.();
                  },
                },
                'Impara',
              ),
        ),
      );
    }
  };
  const box = h(
    'div',
    { class: 'modal-back' },
    h(
      'div',
      { class: 'modal grimoire', role: 'dialog', 'aria-label': 'Grimorio' },
      h('button', { class: 'icon-btn close', type: 'button', 'aria-label': 'Chiudi', onclick: close }, '×'),
      h('h2', null, 'Grimorio'),
      h('p', { class: 'grim-sub' }, 'Ogni livello di fama dà un punto abilità, e così alcune missioni. Le tecniche imparate valgono per tutta la squadra.'),
      pts,
      list,
    ),
  );
  render();
  parent.append(box);
}

// ───────────────────────── Diario delle missioni ─────────────────────────

export interface JournalHooks {
  track(id: string): void;
  grimoire(): void;
  armory(): void;
  map(): void;
  onClose(): void;
}

/** chip di una ricompensa: icona e valore */
function rewardChips(q: QuestDef) {
  const r = q.reward;
  const chips: [string, string, string][] = [['xp', '✦', `${r.xp} XP`], ['coin', '●', `${r.coins} monete`]];
  if (r.points) chips.push(['pt', '◆', `${r.points} punt${r.points > 1 ? 'i' : 'o'} abilità`]);
  if (r.potions) chips.push(['pot', '♥', `${r.potions} pozioni`]);
  if (r.pack) chips.push(['pack', '▣', `Busta ${r.pack}`]);
  return h('div', { class: 'jq-rewards' }, chips.map(([k, i, t]) => h('span', { class: `rw ${k}` }, h('i', null, i), t)));
}

/**
 * Diario: a sinistra le missioni divise fra storia e secondarie, con lo stato e una barra;
 * a destra la missione scelta, spiegata per intero, con obiettivo, ricompensa e "Segui".
 */
export function journalDialog(parent: HTMLElement, p: Profile, hooks: JournalHooks) {
  let closed = false;
  const close = () => {
    if (closed) return;
    closed = true;
    window.removeEventListener('keydown', onKey, true);
    box.remove();
    hooks.onClose();
  };
  const list = active(p);
  // prima quelle da consegnare, poi la storia, poi le altre
  const order = (q: QuestDef) => (p.quests[q.id].s === 'pronta' ? 0 : 1) * 10 + (q.main ? 0 : 1);
  list.sort((a, b) => order(a) - order(b));
  let sel = list.find((q) => q.id === p.track)?.id ?? list[0]?.id ?? null;
  const done = QUESTS.filter((q) => p.quests[q.id]?.s === 'fatta');
  const next = p.fame >= FAME_CAP ? 0 : xpToNext(p.fame);

  const listEl = h('div', { class: 'jq-list' });
  const detail = h('div', { class: 'jq-detail' });

  const row = (q: QuestDef) => {
    const st = p.quests[q.id];
    const g = goal(q);
    const ready = st.s === 'pronta';
    return h(
      'button',
      {
        class: `jq-row${q.id === sel ? ' sel' : ''}${ready ? ' ready' : ''}${q.main ? ' main' : ''}`,
        type: 'button',
        onclick: () => {
          sel = q.id;
          play('tap');
          render();
        },
      },
      h('span', { class: 'jq-ico', 'aria-hidden': 'true' }, ready ? '?' : q.main ? '★' : '!'),
      h(
        'span',
        { class: 'jq-txt' },
        h('b', null, q.title, p.track === q.id ? h('em', { class: 'jq-on' }, 'seguita') : null),
        h('span', null, ready ? `Torna da ${NPCS[q.giver].name}` : g > 1 ? `${q.objective.label}` : q.objective.label),
        h('span', { class: 'jq-bar' }, h('i', { style: `width:${ready ? 100 : Math.round((st.n / g) * 100)}%` })),
      ),
    );
  };

  const render = () => {
    const main = list.filter((q) => q.main);
    const side = list.filter((q) => !q.main);
    listEl.replaceChildren(
      ...(list.length
        ? [
            main.length ? h('h3', { class: 'jq-head' }, 'Storia') : null,
            ...main.map(row),
            side.length ? h('h3', { class: 'jq-head' }, 'Secondarie') : null,
            ...side.map(row),
          ].filter(Boolean) as HTMLElement[]
        : [h('p', { class: 'journal-empty' }, 'Nessuna missione in corso. Cerca gli abitanti con il “!” sopra la testa.')]),
      done.length ? h('p', { class: 'jq-done' }, `✓ ${done.length} completat${done.length > 1 ? 'e' : 'a'}: ${done.map((q) => q.title).join(', ')}`) : '',
    );
    const q = list.find((x) => x.id === sel);
    if (!q) {
      detail.replaceChildren(h('p', { class: 'jq-none' }, 'Scegli una missione dalla lista.'));
      return;
    }
    const st = p.quests[q.id];
    const g = goal(q);
    const ready = st.s === 'pronta';
    const on = p.track === q.id;
    detail.replaceChildren(
      h('div', { class: 'jq-kind' }, q.main ? '★ Storia principale' : 'Missione secondaria', h('span', null, `Fama consigliata ${q.level}`)),
      h('h3', { class: 'jq-title' }, q.title),
      h('p', { class: 'jq-giver' }, `Data da ${NPCS[q.giver].name}`),
      h('p', { class: 'jq-desc' }, `«${ready ? q.done : q.offer}»`),
      h(
        'div',
        { class: `jq-goal${ready ? ' ready' : ''}` },
        h('small', null, ready ? 'Fatto! Ora:' : 'Obiettivo'),
        h('b', null, ready ? `Torna da ${NPCS[q.giver].name} per la ricompensa` : q.objective.label),
        g > 1 || ready ? h('span', { class: 'jq-bar big' }, h('i', { style: `width:${ready ? 100 : Math.round((st.n / g) * 100)}%` }), h('em', null, ready ? 'Completato' : `${st.n} / ${g}`)) : null,
      ),
      h('small', { class: 'jq-rw-head' }, 'Ricompensa'),
      rewardChips(q),
      h(
        'div',
        { class: 'jq-actions' },
        h(
          'button',
          {
            class: `btn${on ? '' : ' primary'}`,
            type: 'button',
            disabled: on,
            onclick: () => {
              hooks.track(q.id);
              play('tap');
              close();
            },
          },
          on ? '✓ La stai seguendo' : 'Segui questa missione',
        ),
        h('button', { class: 'btn', type: 'button', onclick: () => (close(), hooks.map()) }, 'Mostra sulla mappa'),
      ),
    );
    detail.classList.remove('swap-in');
    void detail.offsetWidth;
    detail.classList.add('swap-in');
  };

  const box = h(
    'div',
    { class: 'modal-back' },
    h(
      'div',
      { class: 'modal journal', role: 'dialog', 'aria-label': 'Diario delle missioni' },
      h('button', { class: 'icon-btn close', type: 'button', 'aria-label': 'Chiudi', onclick: close }, '×'),
      h(
        'header',
        { class: 'jq-top' },
        h('h2', null, 'Diario'),
        h(
          'div',
          { class: 'jq-fame' },
          h('b', null, `Fama ${p.fame}`),
          h('span', { class: 'jq-bar xp' }, h('i', { style: `width:${next ? Math.round((p.xp / next) * 100) : 100}%` }), h('em', null, next ? `${p.xp} / ${next} XP` : 'massima')),
        ),
        h(
          'div',
          { class: 'journal-btns' },
          h('button', { class: 'btn tiny', type: 'button', onclick: () => (close(), hooks.map()) }, 'Mappa'),
          h('button', { class: 'btn tiny', type: 'button', onclick: () => (close(), hooks.grimoire()) }, `Grimorio (${p.points})`),
          h('button', { class: 'btn tiny', type: 'button', onclick: () => (close(), hooks.armory()) }, `Armeria (${p.armi.length})`),
        ),
      ),
      h('div', { class: 'jq-cols' }, listEl, detail),
    ),
  );
  const onKey = (e: KeyboardEvent) => {
    const k = e.key.toLowerCase();
    if (k === 'escape' || k === 'tab') {
      e.preventDefault();
      e.stopPropagation();
      close();
    }
  };
  window.addEventListener('keydown', onKey, true);
  render();
  parent.append(box);
}

// ───────────────────────── Mappa intera ─────────────────────────

export type MapMode = 'mondo' | 'villaggio';

export interface MapHooks {
  /** disegna la mappa nel canvas, intera o solo il villaggio */
  draw(cv: HTMLCanvasElement, mode: MapMode): void;
  onClose(): void;
}

/** Mappa a tutto schermo: Mondo o Villaggio, con la legenda dei segni. Si ridisegna da sola. */
export function mapDialog(parent: HTMLElement, hooks: MapHooks) {
  let mode: MapMode = 'mondo';
  let closed = false;
  let raf = 0;
  const close = () => {
    if (closed) return;
    closed = true;
    cancelAnimationFrame(raf);
    window.removeEventListener('keydown', onKey, true);
    box.remove();
    hooks.onClose();
  };
  const cv = h('canvas', { class: 'world-map', width: 864, height: 672, 'aria-label': 'Mappa delle Terre di Pietranera' });
  const tabs = (['mondo', 'villaggio'] as MapMode[]).map((m) =>
    h('button', { class: 'btn tiny', type: 'button', role: 'tab', onclick: () => ((mode = m), play('tap'), sync()) }, m === 'mondo' ? 'Mondo' : 'Villaggio'),
  );
  const sync = () => {
    tabs.forEach((t, i) => {
      const on = (i === 0) === (mode === 'mondo');
      t.classList.toggle('primary', on);
      t.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    cv.classList.remove('swap-in');
    void cv.offsetWidth;
    cv.classList.add('swap-in');
  };
  const loop = () => {
    hooks.draw(cv, mode);
    raf = requestAnimationFrame(loop);
  };
  const lg = (c: string, t: string) => h('span', null, h('i', { class: `lg ${c}` }), t);
  const box = h(
    'div',
    { class: 'modal-back' },
    h(
      'div',
      { class: 'modal map-modal', role: 'dialog', 'aria-label': 'Mappa' },
      h('button', { class: 'icon-btn close', type: 'button', 'aria-label': 'Chiudi', onclick: close }, '×'),
      h('div', { class: 'map-tabs', role: 'tablist' }, h('h2', null, 'Mappa'), ...tabs),
      h('div', { class: 'map-frame' }, cv),
      h('p', { class: 'map-legend' }, lg('hero', 'tu'), lg('goal', 'obiettivo'), lg('shop', 'bottega'), lg('trader', 'mercante'), lg('npc', 'missione'), lg('boss', 'boss'), lg('chest', 'forziere'), lg('altar', 'altare'), lg('place', 'luogo')),
    ),
  );
  const onKey = (e: KeyboardEvent) => {
    const k = e.key.toLowerCase();
    if (k === 'escape' || k === 'm') {
      e.preventDefault();
      e.stopPropagation();
      close();
    }
    if (k === 'tab') {
      e.preventDefault();
      e.stopPropagation();
      mode = mode === 'mondo' ? 'villaggio' : 'mondo';
      sync();
    }
  };
  window.addEventListener('keydown', onKey, true);
  sync();
  parent.append(box);
  loop();
}

// ───────────────────────── botteghe e casa ─────────────────────────

export interface ShopHooks {
  /** prova a comprare: testo di errore o risultato */
  buy(id: string): string | null;
  coins(): number;
  offers(): Offer[];
  onClose(): void;
  /** squadra in campo: la Scuola d'armi mostra le tecniche dell'eroe attivo e si può cambiare da qui */
  team?(): { name: string; portrait?: string; active: boolean; alive: boolean }[];
  swap?(i: number): boolean;
}

/** Bottega: le merci in schede, il prezzo e "Compra". Gli acquisti si vedono subito. */
export function shopDialog(parent: HTMLElement, shop: ShopDef, hooks: ShopHooks) {
  const close = () => {
    box.remove();
    window.removeEventListener('keydown', onKey, true);
    hooks.onClose();
  };
  const doSwap = (i: number) => {
    if (!hooks.swap?.(i)) return;
    play('portale');
    render();
    list.classList.remove('swap-in');
    void list.offsetWidth;
    list.classList.add('swap-in');
  };
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      close();
    } else if (hooks.team && ['1', '2', '3'].includes(e.key)) {
      e.preventDefault();
      e.stopPropagation();
      doSwap(Number(e.key) - 1);
    }
  };
  window.addEventListener('keydown', onKey, true);
  const teamBar = h('div', { class: 'shop-team' });
  const coins = h('span', { class: 'shop-coins' });
  const list = h('div', { class: 'shop-list' });
  const render = (flash?: string) => {
    coins.textContent = '';
    coins.append(coinIcon(), ` ${hooks.coins()}`);
    list.textContent = '';
    if (hooks.team) {
      teamBar.textContent = '';
      hooks.team().forEach((m, i) =>
        teamBar.append(
          h(
            'button',
            { class: `shop-hero${m.active ? ' on' : ''}`, type: 'button', disabled: !m.alive, onclick: () => doSwap(i), title: `Tasto ${i + 1}` },
            m.portrait ? h('img', { src: m.portrait, alt: '' }) : null,
            h('span', null, m.name),
            h('small', null, m.active ? 'in campo' : `tasto ${i + 1}`),
          ),
        ),
      );
    }
    const offers = hooks.offers();
    if (!offers.length) list.append(h('p', { class: 'journal-empty' }, 'Per ora non c’è niente per te. Torna più avanti.'));
    offers.forEach((o, i) => {
      const can = !o.owned && !o.locked && hooks.coins() >= o.price;
      const item = h(
        'div',
        { class: `shop-item${o.owned ? ' owned' : ''}${flash === o.id ? ' bought' : ''}`, style: `animation-delay:${flash ? 0 : i * 40}ms` },
        h('span', { class: 'shop-tag' }, o.tag),
        h('b', null, o.name),
        h('p', null, o.desc),
        h(
          'button',
          {
            class: `btn tiny${can ? ' primary' : ''}`,
            type: 'button',
            disabled: !can,
            onclick: () => {
              const err = hooks.buy(o.id);
              if (err) {
                play('tap');
                return;
              }
              render(o.id);
            },
          },
          o.owned ? 'Già tuo' : o.locked ? o.locked : o.price ? h('span', null, 'Compra · ', coinIcon(), ` ${o.price}`) : 'Ascolta',
        ),
      );
      list.append(item);
    });
  };
  const box = h(
    'div',
    { class: 'modal-back' },
    h(
      'div',
      { class: 'modal shop', role: 'dialog', 'aria-label': shop.name },
      h('button', { class: 'icon-btn close', type: 'button', 'aria-label': 'Chiudi', onclick: close }, '×'),
      h('h2', { style: `color:${shop.color}` }, shop.name),
      h('p', { class: 'shop-intro' }, `«${shop.intro}»`),
      hooks.team ? teamBar : null,
      coins,
      list,
    ),
  );
  render();
  parent.append(box);
}

export interface HomeHooks {
  rest(): void;
  onClose(): void;
}

/** La casa del giocatore: per ora ci si riposa; l'arredamento arriverà più avanti. */
export function homeDialog(parent: HTMLElement, p: Profile, hooks: HomeHooks) {
  const close = () => {
    box.remove();
    window.removeEventListener('keydown', onKey, true);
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
  const visits = p.casa?.visite ?? 0;
  const box = h(
    'div',
    { class: 'modal-back' },
    h(
      'div',
      { class: 'modal casa', role: 'dialog', 'aria-label': 'Casa tua' },
      h('button', { class: 'icon-btn close', type: 'button', 'aria-label': 'Chiudi', onclick: close }, '×'),
      h('h2', null, 'Casa tua'),
      h('div', { class: 'casa-room', 'aria-hidden': 'true' }),
      h('p', { class: 'grim-sub' }, visits <= 1 ? 'Il villaggio ti ha dato una casa tutta tua: quattro mura, un camino e un letto che scricchiola. È vuota, ma è tua.' : 'Il camino è acceso e il letto ti aspetta.'),
      h('p', { class: 'grim-sub' }, 'Presto potrai arredarla e decorarla con quello che trovi nelle tue avventure.'),
      h(
        'button',
        {
          class: 'btn primary wide',
          type: 'button',
          onclick: () => {
            hooks.rest();
            close();
          },
        },
        'Riposa (squadra in piena salute, pozioni ricaricate fino a 3)',
      ),
    ),
  );
  parent.append(box);
}
