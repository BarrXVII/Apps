// Finestre del gioco di ruolo: dialogo con gli NPC, Grimorio delle tecniche e Diario con la mappa.
import { heartsEl } from './story';
import { worldCounts } from '../game/mondo';
import { CATEGORIES, CATEGORY_BY_ID, TECHNIQUES, TECH_CAT, canUseTechnique, categoryOf, equippedPair, heroById, type Category } from '../game/heroes';
import { GRIMOIRE_COST, NPCS, QUESTS, active, goal, learn, xpToNext, FAME_CAP, type Choice, type QuestDef, type Talk } from '../game/quests';
import type { Profile } from '../game/save';
import { play } from '../audio';
import { coinIcon, h, guideLine } from './dom';
import { deltaPop, rollCounter, spendCoins } from './coinfx';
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
      h('div', { class: 'dlg-head' }, h('b', null, t.npc.name), h('span', null, t.npc.title), t.hearts !== undefined ? heartsEl(t.hearts) : null, t.quest ? h('em', { class: t.quest.main ? 'main' : '' }, t.quest.main ? `★ ${t.quest.title}` : t.quest.title) : null),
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

/**
 * Grimorio diviso per categorie (Assalto, Tank, Supporto, Tiratore, Mago). Una tecnica imparata
 * la possono usare solo gli eroi della sua categoria; in alto si sceglie l'eroe della squadra
 * a cui assegnarla, e la scheda si apre sulla sua categoria.
 */
export function grimoireDialog(parent: HTMLElement, p: Profile, hooks: GrimoireHooks) {
  const close = () => {
    window.removeEventListener('keydown', onKey, true);
    box.remove();
    hooks.onClose?.();
  };
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      close();
    }
  };
  window.addEventListener('keydown', onKey, true);
  const team = (p.team.length ? p.team : Object.keys(p.heroes)).filter((id) => p.heroes[id]);
  let hid = hooks.heroId && p.heroes[hooks.heroId] ? hooks.heroId : team[0];
  let cat: Category = hid ? categoryOf(heroById(hid)) : 'assalto';
  const heroes = h('div', { class: 'grim-heroes' });
  const tabs = h('div', { class: 'grim-tabs', role: 'tablist' });
  const info = h('p', { class: 'grim-cat' });
  const list = h('div', { class: 'grim-list' });
  const pts = h('b', { class: 'grim-points' });

  const equipRow = (id: string) => {
    const o = hid ? p.heroes[hid] : undefined;
    if (!hid || !o) return null;
    const def = heroById(hid);
    if (!canUseTechnique(def, id)) {
      const u = UNIQUE_BY_ID[id];
      const c = TECH_CAT[id];
      return h('small', { class: 'ab-note' }, u ? `Solo per ${heroById(u.hero).name}` : c ? `Solo per ${CATEGORY_BY_ID[c].who}` : '');
    }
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

  const card = (id: string, cost: number | null) => {
    const a = TECHNIQUES[id];
    const known = p.grimoire.includes(id);
    const can = cost !== null && !known && p.points >= cost;
    const u = UNIQUE_BY_ID[id];
    const kind = u ? `Unica di ${heroById(u.hero).name}` : MERCHANT_TECHS.has(id) ? (known ? 'Unica · imparata' : 'Unica · dal mercante') : known ? 'Imparata' : `${cost} punt${cost === 1 ? 'o' : 'i'}`;
    return h(
      'div',
      { class: `ability tech${known ? ' on' : ''}${can || known ? '' : ' locked'}` },
      h('span', { class: 'ab-kind skill' }, kind),
      h('b', null, a.name),
      h('small', null, `ricarica ${a.cost} s`),
      h('p', null, a.desc),
      known
        ? equipRow(id)
        : cost === null
          ? h('small', { class: 'ab-note' }, 'Si compra da un mercante errante')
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
                  hooks.toast(`Hai imparato ${a.name}! Ora la possono usare ${CATEGORY_BY_ID[cat].who}.`);
                  render();
                  hooks.onChange?.();
                },
              },
              'Impara',
            ),
    );
  };

  const render = () => {
    pts.textContent = `${p.points} punt${p.points === 1 ? 'o' : 'i'} abilità`;
    // eroi della squadra: toccarne uno apre la sua categoria
    heroes.replaceChildren(
      h('small', null, 'Assegna a'),
      ...team.map((id) => {
        const d = heroById(id);
        const c = CATEGORY_BY_ID[categoryOf(d)];
        return h(
          'button',
          {
            class: `grim-hero${id === hid ? ' on' : ''}`,
            type: 'button',
            style: `--cat:${c.color}`,
            onclick: () => {
              hid = id;
              cat = c.id;
              play('tap');
              render();
            },
          },
          h('b', null, d.name),
          h('span', null, c.icon, ' ', c.name),
        );
      }),
    );
    tabs.replaceChildren(
      ...CATEGORIES.map((c) => {
        const mine = team.filter((id) => categoryOf(heroById(id)) === c.id).map((id) => heroById(id).name);
        return h(
          'button',
          {
            class: `grim-tab${c.id === cat ? ' on' : ''}`,
            type: 'button',
            role: 'tab',
            'aria-selected': c.id === cat ? 'true' : 'false',
            style: `--cat:${c.color}`,
            onclick: () => {
              cat = c.id;
              play('tap');
              render();
            },
          },
          h('i', { 'aria-hidden': 'true' }, c.icon),
          h('b', null, c.name),
          h('small', null, mine.length ? mine.join(', ') : '—'),
        );
      }),
    );
    const c = CATEGORY_BY_ID[cat];
    info.style.setProperty('--cat', c.color);
    info.textContent = `${c.icon} ${c.name}: ${c.desc}`;
    list.textContent = '';
    // prima le tecniche del Grimorio, poi quelle uniche dei mercanti della stessa categoria
    for (const [id, cost] of Object.entries(GRIMOIRE_COST)) if (TECH_CAT[id] === cat) list.append(card(id, cost));
    for (const id of MERCHANT_TECHS) if (TECH_CAT[id] === cat) list.append(card(id, null));
    // le uniche della Scuola d'armi già comprate, degli eroi di questa categoria
    for (const id of p.grimoire) {
      const u = UNIQUE_BY_ID[id];
      if (u && categoryOf(heroById(u.hero)) === cat) list.append(card(id, null));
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
      h('p', { class: 'grim-sub' }, 'Ogni livello di fama dà un punto abilità, e così alcune missioni. Ogni tecnica la usano solo gli eroi della sua categoria.'),
      pts,
      heroes,
      tabs,
      info,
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
  /** diario dei segreti: indizi, amicizie e scelte della storia */
  secrets?(): void;
  /** diario del viaggio: il libro che si scrive da solo, e quante pagine nuove ha */
  travel?(): void;
  travelNews?: number;
  /** mondo: le mappe del tesoro in mano */
  treasure?(): void;
  onClose(): void;
  /** riga del calendario (stagione, giorno, prossima festa) */
  calendar?(): string;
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
/** Esplorazione del mondo: luoghi segreti, punti panoramici e tesori trovati. */
function exploreLine(p: Profile) {
  const c = worldCounts(p);
  return h(
    'p',
    { class: 'jq-explore' },
    h('span', null, `◇ Segreti ${c.segreti}/${c.segretiTot}`),
    h('span', null, `◉ Panorami ${c.panorami}/${c.panoramiTot}`),
    h('span', null, `✕ Tesori ${c.tesori}${c.mappe ? ` · mappe ${c.mappe}` : ''}`),
  );
}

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
      exploreLine(p),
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
          hooks.travel ? h('button', { class: `btn tiny${hooks.travelNews ? ' glow' : ''}`, type: 'button', onclick: () => (close(), hooks.travel!()) }, `Viaggio${hooks.travelNews ? ` (${hooks.travelNews})` : ''}`) : null,
          h('button', { class: 'btn tiny', type: 'button', onclick: () => (close(), hooks.map()) }, 'Mappa'),
          h('button', { class: 'btn tiny', type: 'button', onclick: () => (close(), hooks.grimoire()) }, `Grimorio (${p.points})`),
          h('button', { class: 'btn tiny', type: 'button', onclick: () => (close(), hooks.armory()) }, `Armeria (${p.armi.length})`),
          hooks.secrets ? h('button', { class: 'btn tiny', type: 'button', onclick: () => (close(), hooks.secrets!()) }, 'Segreti') : null,
          hooks.treasure && p.tesori?.mappe.length ? h('button', { class: 'btn tiny', type: 'button', onclick: () => (close(), hooks.treasure!()) }, `Tesori (${p.tesori.mappe.length})`) : null,
        ),
        hooks.calendar ? h('div', { class: 'jq-cal' }, hooks.calendar()) : null,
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

/** Zoom e centro della mappa (in caselle); `k` lo scrive chi disegna: pixel del canvas per casella. */
export interface MapView {
  zoom: number;
  cx: number | null;
  cy: number | null;
  k: number;
}

export interface MapHooks {
  /** disegna la mappa nel canvas, intera o solo il villaggio, con lo zoom e il centro dati */
  draw(cv: HTMLCanvasElement, mode: MapMode, view: MapView): void;
  /** tocco sulla mappa (senza trascinare), in caselle del mondo: true se ha fatto qualcosa */
  tap?(mode: MapMode, x: number, y: number, close: () => void): boolean;
  /** riga in cima alla mappa (es. "Tocca una pietra per viaggiare") */
  banner?: string;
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
  // ogni scheda ricorda il suo zoom e dove la si è spostata
  const views: Record<MapMode, MapView> = { mondo: { zoom: 1, cx: null, cy: null, k: 1 }, villaggio: { zoom: 1, cx: null, cy: null, k: 1 } };
  const ZOOM: Record<MapMode, [number, number]> = { mondo: [1, 6], villaggio: [0.7, 3] };
  const loop = () => {
    hooks.draw(cv, mode, views[mode]);
    raf = requestAnimationFrame(loop);
  };
  /** pixel dello schermo → pixel del canvas */
  const scale = () => cv.width / (cv.clientWidth || cv.width);
  const canvasPt = (cx: number, cy: number) => {
    const r = cv.getBoundingClientRect();
    return { x: (cx - r.left) * scale(), y: (cy - r.top) * scale() };
  };
  /** zoom attorno a un punto del canvas: la casella sotto il dito resta ferma */
  const zoomAt = (f: number, px = cv.width / 2, py = cv.height / 2) => {
    const v = views[mode];
    const [lo, hi] = ZOOM[mode];
    const nz = Math.max(lo, Math.min(hi, v.zoom * f));
    if (nz === v.zoom || v.cx === null || v.cy === null) return;
    const k0 = v.k;
    const k1 = (v.k / v.zoom) * nz;
    v.cx += (px - cv.width / 2) / k0 - (px - cv.width / 2) / k1;
    v.cy += (py - cv.height / 2) / k0 - (py - cv.height / 2) / k1;
    v.zoom = nz;
  };
  const pts = new Map<number, { x: number; y: number }>();
  let pinch = 0;
  let downAt: { x: number; y: number; moved: number; multi: boolean } | null = null;
  cv.addEventListener('pointerdown', (e) => {
    cv.setPointerCapture(e.pointerId);
    if (!pts.size) downAt = { x: e.clientX, y: e.clientY, moved: 0, multi: false };
    else if (downAt) downAt.multi = true;
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pts.size === 2) {
      const [a, b] = [...pts.values()];
      pinch = Math.hypot(a.x - b.x, a.y - b.y);
    }
    cv.classList.add('dragging');
  });
  cv.addEventListener('pointermove', (e) => {
    const old = pts.get(e.pointerId);
    if (!old) return;
    const v = views[mode];
    if (downAt) downAt.moved = Math.max(downAt.moved, Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y));
    if (pts.size === 1 && v.cx !== null && v.cy !== null) {
      // trascinare sposta la mappa
      v.cx -= ((e.clientX - old.x) * scale()) / v.k;
      v.cy -= ((e.clientY - old.y) * scale()) / v.k;
    }
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pts.size === 2) {
      // due dita: si allarga o si stringe, attorno al punto in mezzo
      const [a, b] = [...pts.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (pinch > 0) {
        const m = canvasPt((a.x + b.x) / 2, (a.y + b.y) / 2);
        zoomAt(d / pinch, m.x, m.y);
      }
      pinch = d;
    }
  });
  const up = (e: PointerEvent) => {
    const was = pts.has(e.pointerId);
    pts.delete(e.pointerId);
    if (was && !pts.size && downAt && !downAt.multi && downAt.moved < 10 && e.type === 'pointerup' && hooks.tap) {
      const v = views[mode];
      if (v.cx !== null && v.cy !== null) {
        const m = canvasPt(e.clientX, e.clientY);
        hooks.tap(mode, v.cx + (m.x - cv.width / 2) / v.k, v.cy + (m.y - cv.height / 2) / v.k, close);
      }
    }
    if (!pts.size) downAt = null;
    pinch = 0;
    if (!pts.size) cv.classList.remove('dragging');
  };
  cv.addEventListener('pointerup', up);
  cv.addEventListener('pointercancel', up);
  cv.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      const m = canvasPt(e.clientX, e.clientY);
      zoomAt(e.deltaY < 0 ? 1.18 : 1 / 1.18, m.x, m.y);
    },
    { passive: false },
  );
  const zoomBtns = h(
    'div',
    { class: 'map-zoom' },
    h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Avvicina', onclick: () => zoomAt(1.4) }, '+'),
    h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Allontana', onclick: () => zoomAt(1 / 1.4) }, '−'),
    h(
      'button',
      {
        class: 'icon-btn',
        type: 'button',
        'aria-label': 'Torna su di te',
        onclick: () => {
          const v = views[mode];
          v.cx = v.cy = null;
          v.zoom = mode === 'mondo' ? 2.2 : 1.4;
          views[mode].cx = null;
          // il disegno ricentra sull'eroe al prossimo fotogramma
          (views[mode] as MapView & { onHero?: boolean }).onHero = true;
        },
      },
      '◎',
    ),
  );
  const lg = (c: string, t: string) => h('span', null, h('i', { class: `lg ${c}` }), t);
  const box = h(
    'div',
    { class: 'modal-back' },
    h(
      'div',
      { class: 'modal map-modal', role: 'dialog', 'aria-label': 'Mappa' },
      h('button', { class: 'icon-btn close', type: 'button', 'aria-label': 'Chiudi', onclick: close }, '×'),
      h('div', { class: 'map-tabs', role: 'tablist' }, h('h2', null, 'Mappa'), ...tabs, hooks.banner ? h('span', { class: 'map-banner' }, hooks.banner) : ''),
      h('div', { class: 'map-frame' }, h('div', { class: 'map-stage' }, cv, zoomBtns)),
      h('p', { class: 'map-legend' }, lg('hero', 'tu'), lg('goal', 'obiettivo'), lg('shop', 'bottega'), lg('trader', 'mercante'), lg('npc', 'missione'), lg('boss', 'boss'), lg('chest', 'forziere'), lg('altar', 'altare'), lg('bld', 'edificio'), lg('runestone', 'pietra'), lg('event', 'evento'), lg('place', 'luogo')),
    ),
  );
  const onKey = (e: KeyboardEvent) => {
    const k = e.key.toLowerCase();
    if (k === 'escape' || k === 'm') {
      e.preventDefault();
      e.stopPropagation();
      close();
    }
    if (k === '+' || k === '=') zoomAt(1.3);
    if (k === '-') zoomAt(1 / 1.3);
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
  const guide = guideLine();
  const render = (flash?: string, rollFrom?: number) => {
    if (rollFrom === undefined) {
      coins.textContent = '';
      coins.append(coinIcon(), ` ${hooks.coins()}`);
    } else rollCounter(coins, rollFrom, hooks.coins(), 700, coinIcon);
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
    {
      const open = offers.filter((o) => !o.owned && !o.locked);
      const can = open.filter((o) => o.price <= hooks.coins());
      if (flash) guide.set('Comprato! Lo trovi nella bisaccia, nell’armeria o tra le tecniche dell’eroe');
      else if (!open.length) guide.set('Hai già tutto quello che vende: torna quando avrai fatto strada');
      else if (!can.length) guide.set(`Ti servono altre monete (la cosa più economica costa ${Math.min(...open.map((o) => o.price))}): le danno bauli, mostri e missioni`);
      else guide.set(hooks.team ? 'Le tecniche cambiano con l’eroe in campo: toccane uno sopra per vedere le sue' : 'Il pulsante dorato vuol dire che puoi permettertelo');
    }
    offers.forEach((o, i) => {
      const short = o.price - hooks.coins();
      const can = !o.owned && !o.locked && short <= 0;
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
              const before = hooks.coins();
              const err = hooks.buy(o.id);
              if (err) {
                play('tap');
                return;
              }
              const spent = before - hooks.coins();
              render(o.id, spent > 0 ? before : undefined);
              if (spent > 0) {
                // le monete volano dalla borsa alla merce comprata
                const target = list.children[i] as HTMLElement | undefined;
                spendCoins(coins, target ?? null, spent);
                deltaPop(coins, -spent);
              }
            },
          },
          o.owned
            ? 'Già tuo'
            : o.locked
              ? o.locked
              : !o.price
                ? 'Ascolta'
                : short > 0
                  ? h('span', { class: 'short' }, coinIcon(), ` ${o.price} · mancano ${short}`)
                  : h('span', null, 'Compra · ', coinIcon(), ` ${o.price}`),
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
      guide.el,
      list,
    ),
  );
  render();
  parent.append(box);
}
