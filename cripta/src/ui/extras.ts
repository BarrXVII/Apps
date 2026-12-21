// Finestre delle novità: equipaggiamento, bestiario e imprese, cucina, bacheca degli incarichi,
// falegname, mercante misterioso e il minigioco della pesca. Tutte con la stessa cornice ferma:
// a sinistra una lista che scorre (solo lei), a destra il dettaglio, la pagina non scorre mai.
import { bossRankNext, bossVictories, fmtTime, rankLabel, rematchIn } from '../game/rematch';
import { play } from '../audio';
import { RARITY_COLOR, RARITY_LABEL, heroById } from '../game/heroes';
import type { Profile } from '../game/save';
import { GEAR, GEAR_BY_ID, gearPerks, gearScore, type GearDef } from '../game/gear';
import { BESTIARY, TROPHIES, homesOf, knowledge, lore, statsAt } from '../game/bestiary';
import { REGIONS } from '../game/overworld';
import { ITEM_BY_ID, RARITY_ITEM_COLOR, RECIPES, effectLines, haveFor, recipeCost, type Recipe, type Stack } from '../game/items';
import { taskText, type DailyState, type DailyTask } from '../game/daily';
import { FURNITURE, FURN_BY_ID, SPOTS, bonusLines, type FurnDef } from '../game/furniture';
import { HOUSE_W, HOUSE_H, generateHouse } from '../game/house';
import { coinIcon, fmt, h } from './dom';
import { FISH, FISH_DEF, FISH_RARITY, fishValue, fmtKg, sizeLabel, type Catch } from '../game/fish';
import { catchPreview } from '../render/fishmodel';
import { gearIcon, itemIcon } from './icons';
import { enemyFace } from '../render/portraits';

// ───────────────────────── cornice comune ─────────────────────────

interface Panel {
  box: HTMLElement;
  frame: HTMLElement;
  tabs: HTMLElement;
  left: HTMLElement;
  right: HTMLElement;
  sub: HTMLElement;
  note: (t: string, good?: boolean) => void;
  close: () => void;
}

export function panel(parent: HTMLElement, title: string, cls: string, onClose: () => void, closeKeys: string[] = []): Panel {
  let closed = false;
  const close = () => {
    if (closed) return;
    closed = true;
    window.removeEventListener('keydown', onKey, true);
    box.remove();
    onClose();
  };
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape' || closeKeys.includes(e.key.toLowerCase())) {
      e.preventDefault();
      e.stopPropagation();
      close();
    }
  };
  window.addEventListener('keydown', onKey, true);
  const tabs = h('div', { class: 'x-tabs' });
  const left = h('div', { class: 'x-list' });
  const right = h('div', { class: 'x-detail' });
  const sub = h('span', { class: 'x-sub' });
  const noteEl = h('div', { class: 'inv-note' });
  let noteT = 0;
  const note = (t: string, good = false) => {
    noteEl.textContent = t;
    noteEl.classList.toggle('good', good);
    noteEl.classList.add('show');
    clearTimeout(noteT);
    noteT = window.setTimeout(() => noteEl.classList.remove('show'), 1800);
  };
  const frame = h(
    'div',
    { class: `modal x-panel ${cls}`, role: 'dialog', 'aria-label': title },
    h('div', { class: 'x-head' }, h('h2', null, title), sub, h('button', { class: 'btn tiny ghost', type: 'button', onclick: close, 'aria-label': 'Chiudi' }, '✕')),
    tabs,
    h('div', { class: 'x-body' }, left, right),
    noteEl,
  );
  const box = h('div', { class: 'modal-back' }, frame);
  parent.append(box);
  return { box, frame, tabs, left, right, sub, note, close };
}

export function tabBar(el: HTMLElement, list: [string, string][], cur: string, pick: (k: string) => void) {
  el.textContent = '';
  for (const [k, label] of list)
    el.append(h('button', { class: `inv-tab${cur === k ? ' on' : ''}`, type: 'button', onclick: () => (play('tap'), pick(k)) }, label));
}

const coins = (n: number) => h('span', { class: 'x-price' }, coinIcon(), fmt(n));

/** Riga della lista a sinistra: icona, nome, una riga piccola sotto, a destra un'etichetta. */
export function row(opts: { icon?: string | HTMLElement; name: string; sub?: string; tag?: string | HTMLElement; color?: string; on?: boolean; dim?: boolean; onclick: () => void; delay?: number }) {
  const ic = typeof opts.icon === 'string' ? h('img', { src: opts.icon, alt: '' }) : opts.icon ?? null;
  return h(
    'button',
    { class: `x-row${opts.on ? ' on' : ''}${opts.dim ? ' dim' : ''}`, type: 'button', onclick: opts.onclick, style: `${opts.color ? `--rc:${opts.color};` : ''}animation-delay:${opts.delay ?? 0}ms` },
    ic ? h('span', { class: 'x-ic' }, ic) : null,
    h('span', { class: 'x-txt' }, h('b', null, opts.name), opts.sub ? h('small', null, opts.sub) : null),
    opts.tag ? h('span', { class: 'x-tag' }, opts.tag) : null,
  );
}

function bar(n: number, goal: number) {
  const f = Math.max(0, Math.min(1, n / Math.max(1, goal)));
  return h('div', { class: `x-bar${f >= 1 ? ' full' : ''}` }, h('i', { style: `width:${Math.round(f * 100)}%` }), h('span', null, `${Math.min(n, goal)}/${goal}`));
}

// ───────────────────────── equipaggiamento ─────────────────────────

const gIcon = (g: GearDef) => gearIcon(g.slot, g.color, g.trim, g.id);

/** "Nuovo pezzo!": come per le armi, con chi può indossarlo subito. */
export function gearFoundDialog(parent: HTMLElement, p: Profile, g: GearDef, onPick: (heroId: string | null) => void) {
  const close = (id: string | null) => {
    window.removeEventListener('keydown', onKey, true);
    box.remove();
    onPick(id);
  };
  const box = h(
    'div',
    { class: 'modal-back' },
    h(
      'div',
      { class: `modal small arma-found r-${g.rarity}`, role: 'dialog', 'aria-label': `Nuovo equipaggiamento: ${g.name}` },
      h('p', { class: 'arma-kicker' }, { elmo: 'Nuovo elmo!', armatura: 'Nuova armatura!', guanti: 'Nuovi guanti!', stivali: 'Nuovi stivali!', anello: 'Nuovo anello!' }[g.slot]),
      h('div', { class: 'x-big', style: `--rc:${RARITY_COLOR[g.rarity]}` }, h('img', { src: gIcon(g), alt: '' }), h('div', null, h('b', { style: `color:${RARITY_COLOR[g.rarity]}` }, g.name), h('small', null, RARITY_LABEL[g.rarity]))),
      h('p', { class: 'arma-lore' }, g.lore),
      h('ul', { class: 'arma-perks' }, gearPerks(g).map((t) => h('li', null, t))),
      h(
        'div',
        { class: 'arma-equip' },
        p.team.map((id, i) => {
          const cur = GEAR_BY_ID[p.heroes[id][g.slot] ?? ''];
          const d = gearScore(g) - gearScore(cur);
          return h('button', { class: `btn${i === 0 ? ' primary' : ''}`, type: 'button', onclick: () => (play('equip'), close(id)) }, `Dallo a ${heroById(id).name}`, h('small', null, d > 0.004 ? '▲ meglio' : d < -0.004 ? '▼ peggio' : ''));
        }),
      ),
      h('button', { class: 'btn ghost wide', type: 'button', onclick: () => (play('tap'), close(null)) }, 'Mettilo nella bisaccia'),
    ),
  );
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      close(null);
    }
  };
  window.addEventListener('keydown', onKey, true);
  parent.append(box);
  play('trofeo');
}

// ───────────────────────── bestiario e imprese ─────────────────────────

export interface BestiaryHooks {
  claim(id: string): string;
  onClose(): void;
}

/** Medaglione del mostro: i suoi due colori col suo volto (o un punto di domanda finché non lo si conosce). */
function beastBadge(color: string, accent: string, glyph: string, boss: boolean, id?: string) {
  const el = h('span', { class: `beast${boss ? ' boss' : ''}`, style: `--c1:${color};--c2:${accent}` }, glyph);
  if (id) volti.push([el, id]), volti.length === 1 && requestAnimationFrame(unVolto);
  return el;
}
/** i volti si disegnano uno per fotogramma: l'elenco si apre subito, l'iniziale resta finché il volto è pronto */
const volti: [HTMLElement, string][] = [];
function unVolto() {
  const t = performance.now();
  // quelli già disegnati escono dalla memoria: se ne sistemano quanti ne stanno in pochi millisecondi
  while (volti.length && performance.now() - t < 5) {
    const [el, id] = volti.shift()!;
    if (el.isConnected) el.replaceChildren(h('img', { src: enemyFace(id), alt: '' }));
  }
  if (volti.length) requestAnimationFrame(unVolto);
}

/** Rivincite: grado, vittorie, tempo migliore e quando torna il boss. */
function rematchLines(p: Profile, id: string): HTMLElement {
  const v = bossVictories(p, id);
  const next = bossRankNext(p, id);
  const best = p.bossRanks?.[id]?.best;
  const wait = rematchIn(p, id);
  return h(
    'ul',
    { class: 'inv-fx x-rank' },
    h('li', null, `Vittorie: ${v} · prossimo scontro: ${rankLabel(next)}`),
    h('li', null, best ? `Tempo migliore: ${fmtTime(best)}` : 'Tempo migliore: —'),
    h('li', null, id === 'boss-ares' ? 'Torna ogni volta che rientri nel Crematorio' : wait > 0 ? `Torna più forte fra ${Math.ceil(wait / 60)} min di gioco` : v ? 'È tornato nella sua tana: ti aspetta' : 'Più lo batti, più torna forte (fino al Grado V)'),
  );
}

export function bestiaryDialog(parent: HTMLElement, p: Profile, hooks: BestiaryHooks) {
  let tab: 'mostri' | 'imprese' = 'mostri';
  let sel: string | null = null;
  const P = panel(parent, 'Bestiario', 'beast-panel', hooks.onClose);
  const render = () => {
    const seen = BESTIARY.filter((e) => (p.bestiario[e.id] ?? 0) > 0 || (e.boss && p.bosses.includes(e.id))).length;
    const ready = TROPHIES.filter((t) => !p.trofei.includes(t.id) && t.check(p)[0] >= t.check(p)[1]).length;
    P.sub.textContent = `${seen}/${BESTIARY.length} scoperti`;
    tabBar(P.tabs, [['mostri', 'Mostri'], ['imprese', ready ? `Imprese (${ready}!)` : 'Imprese']], tab, (k) => ((tab = k as typeof tab), (sel = null), render()));
    P.left.textContent = '';
    P.right.textContent = '';
    if (tab === 'mostri') {
      BESTIARY.forEach((e, i) => {
        const kills = Math.max(p.bestiario[e.id] ?? 0, e.boss ? bossVictories(p, e.id) : 0);
        const k = knowledge(kills, !!e.boss);
        P.left.append(
          row({
            icon: beastBadge(k ? e.color : '#2a2228', k ? e.accent : '#4a4048', k ? e.name[0] : '?', !!e.boss, k ? e.id : undefined),
            name: k ? e.name : '???',
            sub: k ? homesOf(e.id).map((r) => REGIONS[r].name).join(', ') : 'Non ancora incontrato',
            tag: e.boss && bossVictories(p, e.id) ? `${bossVictories(p, e.id)} vitt.` : kills ? `×${kills}` : '',
            on: sel === e.id,
            dim: !k,
            onclick: () => (play('tap'), (sel = e.id), render()),
            delay: Math.min(i, 20) * 15,
          }),
        );
      });
      const e = BESTIARY.find((x) => x.id === sel);
      if (!e) {
        P.right.append(h('p', { class: 'x-hint' }, 'Ogni mostro sconfitto riempie una pagina. A 5 uccisioni scopri le sue forze, a 25 tutti i suoi segreti.'));
        return;
      }
      const kills = Math.max(p.bestiario[e.id] ?? 0, e.boss ? bossVictories(p, e.id) : 0);
      const k = knowledge(kills, !!e.boss);
      if (!k) {
        P.right.append(h('div', { class: 'x-big' }, beastBadge('#2a2228', '#4a4048', '?', !!e.boss), h('div', null, h('b', null, '???'), h('small', null, 'Pagina vuota'))), h('p', { class: 'inv-desc' }, 'Sconfiggine uno per riempire la pagina.'));
        return;
      }
      const st = statsAt(e);
      P.right.append(
        h('div', { class: 'x-big' }, beastBadge(e.color, e.accent, e.name[0], !!e.boss, e.id), h('div', null, h('b', null, e.name), h('small', null, e.boss ? 'Ombra · boss' : `Livello ${st.tier}`))),
        h('p', { class: 'inv-desc' }, `Vive in: ${homesOf(e.id).map((r) => REGIONS[r].name).join(', ')}. Sconfitti: ${kills}.`),
        k >= 2
          ? h('ul', { class: 'inv-fx' }, h('li', null, `Vita ${fmt(st.hp)}`), h('li', null, `Attacco ${fmt(st.atk)}`), h('li', null, `Difesa ${e.def}`), h('li', null, `Lascia circa ${e.coins * (1 + st.tier) } monete`))
          : h('p', { class: 'x-hint' }, `Sconfiggine ${5 - kills} ancora per scoprire le sue forze.`),
        k >= 3 ? h('p', { class: 'x-lore' }, `“${lore(e)}”`) : k === 2 ? h('p', { class: 'x-hint' }, `A 25 sconfitti scopri come combatte (${kills}/25).`) : '',
        e.boss ? rematchLines(p, e.id) : '',
      );
    } else {
      TROPHIES.forEach((t, i) => {
        const [n, goal] = t.check(p);
        const done = p.trofei.includes(t.id);
        const can = !done && n >= goal;
        P.left.append(
          h(
            'div',
            { class: `x-trophy${done ? ' done' : can ? ' ready' : ''}`, style: `animation-delay:${Math.min(i, 20) * 15}ms` },
            h('span', { class: 'x-medal' }, done ? '★' : can ? '!' : '☆'),
            h('div', { class: 'x-txt' }, h('b', null, t.name), h('small', null, t.desc), bar(n, goal)),
            done
              ? h('span', { class: 'x-tag' }, 'riscossa')
              : h(
                  'button',
                  { class: `btn tiny${can ? ' primary' : ''}`, type: 'button', disabled: !can, onclick: () => (P.note(hooks.claim(t.id), true), play('trofeo'), render()) },
                  can ? 'Riscuoti' : h('span', null, coinIcon(), fmt(t.coins)),
                ),
          ),
        );
      });
      P.right.append(
        h('p', { class: 'x-hint' }, 'Le imprese si riscuotono una volta sola.'),
        h('ul', { class: 'inv-fx' }, h('li', null, `Mostri sconfitti: ${fmt(Object.values(p.bestiario).reduce((a, n) => a + n, 0))}`), h('li', null, `Pesci pescati: ${fmt(Object.values(p.pesca).reduce((a, n) => a + n, 0))}`), h('li', null, `Piatti cucinati: ${fmt(p.stat.cucinati ?? 0)}`), h('li', null, `Eventi completati: ${fmt(p.stat.eventi ?? 0)}`)),
      );
    }
  };
  render();
}

// ───────────────────────── cucina ─────────────────────────

export interface CookHooks {
  inv(): Stack[];
  cook(r: Recipe): string | null;
  /** zuppa gratuita della casa: null se fatta, sennò il motivo */
  soup(): string | null;
  soupLeft(): boolean;
  onClose(): void;
}

export function cookDialog(parent: HTMLElement, hooks: CookHooks) {
  let sel: string = 'zuppa';
  const P = panel(parent, 'Ai fornelli', 'cook-panel', hooks.onClose);
  const ingName = (id: string) => (id === 'pesce' ? 'Pesce qualsiasi' : ITEM_BY_ID[id]?.name ?? id);
  const ingIcon = (id: string) => itemIcon(id === 'pesce' ? 'carpa' : id);
  const render = () => {
    const inv = hooks.inv();
    P.sub.textContent = 'Cucina il pescato e gli avanzi: i piatti di casa danno aiuti più forti';
    P.tabs.textContent = '';
    P.left.textContent = '';
    P.left.append(row({ icon: itemIcon('stufato'), name: 'Zuppa della casa', sub: hooks.soupLeft() ? 'Gratis, una per visita: +1 pozione' : 'Già fatta in questa visita', tag: hooks.soupLeft() ? 'gratis' : '', on: sel === 'zuppa', dim: !hooks.soupLeft(), onclick: () => (play('tap'), (sel = 'zuppa'), render()) }));
    const list = [...RECIPES].sort((a, b) => Number(!!recipeCost(inv, b)) - Number(!!recipeCost(inv, a)));
    list.forEach((r, i) => {
      const ok = !!recipeCost(inv, r);
      P.left.append(
        row({
          icon: itemIcon(r.out),
          name: r.name + (r.n > 1 ? ` ×${r.n}` : ''),
          sub: Object.entries(r.inputs)
            .map(([id, n]) => `${n} ${ingName(id).toLowerCase()}`)
            .join(' + '),
          tag: ok ? '✓' : '',
          color: RARITY_ITEM_COLOR[ITEM_BY_ID[r.out].rarity],
          on: sel === r.id,
          dim: !ok,
          onclick: () => (play('tap'), (sel = r.id), render()),
          delay: i * 15,
        }),
      );
    });
    P.right.textContent = '';
    if (sel === 'zuppa') {
      P.right.append(
        h('div', { class: 'x-big' }, h('img', { src: itemIcon('stufato'), alt: '' }), h('div', null, h('b', null, 'Zuppa della casa'), h('small', null, 'Ricetta di nonna Berta'))),
        h('p', { class: 'inv-desc' }, 'Funghi, radici e un pizzico di cenere: diventa una pozione di vita.'),
        h('div', { class: 'inv-actions' }, h('button', { class: 'btn primary', type: 'button', disabled: !hooks.soupLeft(), onclick: () => {
          const err = hooks.soup();
          if (err) P.note(err);
          else P.note('Zuppa pronta: +1 pozione', true);
          render();
        } }, 'Cucina')),
      );
      return;
    }
    const r = RECIPES.find((x) => x.id === sel)!;
    const out = ITEM_BY_ID[r.out];
    const ok = !!recipeCost(inv, r);
    P.right.append(
      h('div', { class: 'x-big', style: `--rc:${RARITY_ITEM_COLOR[out.rarity]}` }, h('img', { src: itemIcon(r.out), alt: '' }), h('div', null, h('b', null, out.name), h('small', null, r.n > 1 ? `Ne fai ${r.n}` : 'Piatto di casa'))),
      h('p', { class: 'inv-desc' }, out.desc),
      h('ul', { class: 'inv-fx' }, effectLines(out).map((l) => h('li', null, l))),
      h(
        'div',
        { class: 'cook-ings' },
        Object.entries(r.inputs).map(([id, n]) => {
          const have = haveFor(inv, id);
          return h('span', { class: `cook-ing${have >= n ? ' ok' : ''}` }, h('img', { src: ingIcon(id), alt: '' }), `${ingName(id)} ${Math.min(have, 99)}/${n}`);
        }),
      ),
      h(
        'div',
        { class: 'inv-actions' },
        h(
          'button',
          {
            class: 'btn primary',
            type: 'button',
            disabled: !ok,
            onclick: () => {
              const err = hooks.cook(r);
              if (err) P.note(err);
              else P.note(`${out.name}: nella bisaccia!`, true);
              render();
            },
          },
          ok ? 'Cucina' : 'Mancano ingredienti',
        ),
      ),
    );
  };
  render();
}

// ───────────────────────── bacheca ─────────────────────────

export interface BoardHooks {
  state(): DailyState;
  claim(t: DailyTask): string;
  onClose(): void;
}

export function boardDialog(parent: HTMLElement, hooks: BoardHooks) {
  const P = panel(parent, 'Bacheca degli incarichi', 'board-panel', hooks.onClose);
  let sel = 0;
  const render = () => {
    const st = hooks.state();
    const now = new Date();
    const left = 24 * 60 - (now.getHours() * 60 + now.getMinutes());
    P.sub.textContent = `Nuovi incarichi tra ${Math.floor(left / 60)} h ${left % 60} min`;
    P.tabs.textContent = '';
    P.left.textContent = '';
    st.tasks.forEach((t, i) => {
      const done = t.n >= t.goal;
      P.left.append(
        h(
          'button',
          { class: `x-trophy task${t.claimed ? ' done' : done ? ' ready' : ''}${sel === i ? ' on' : ''}`, type: 'button', onclick: () => (play('tap'), (sel = i), render()), style: `animation-delay:${i * 40}ms` },
          h('span', { class: 'x-medal' }, t.claimed ? '★' : done ? '!' : '✎'),
          h('div', { class: 'x-txt' }, h('b', null, taskText(t)), bar(t.n, t.goal)),
        ),
      );
    });
    const t = st.tasks[sel];
    P.right.textContent = '';
    if (!t) return;
    const done = t.n >= t.goal;
    P.right.append(
      h('div', { class: 'x-big' }, h('span', { class: 'x-medal big' }, t.claimed ? '★' : done ? '!' : '✎'), h('div', null, h('b', null, taskText(t)), h('small', null, t.claimed ? 'Riscosso' : done ? 'Completato: riscuoti!' : 'In corso'))),
      bar(t.n, t.goal),
      h('ul', { class: 'inv-fx' }, h('li', null, coins(t.coins), ' monete'), h('li', null, `${t.xp} XP`), t.item ? h('li', null, h('img', { src: itemIcon(t.item), alt: '', class: 'inline-ic' }), ITEM_BY_ID[t.item]?.name ?? t.item) : null),
      h(
        'div',
        { class: 'inv-actions' },
        h('button', { class: 'btn primary', type: 'button', disabled: !done || t.claimed, onclick: () => (P.note(hooks.claim(t), true), play('trofeo'), render()) }, t.claimed ? 'Già riscosso' : done ? 'Riscuoti' : 'Non ancora'),
      ),
    );
  };
  render();
}

// ───────────────────────── falegname ─────────────────────────

export interface CarpenterHooks {
  coins(): number;
  buy(f: FurnDef): string | null;
  place(spot: string, furn: string | null): void;
  onClose(): void;
}

/** Piantina della casa con i posti: quello scelto lampeggia, quelli occupati sono pieni. */
function housePlan(cv: HTMLCanvasElement, posti: Record<string, string>, sel: string | null, t: number) {
  const g = cv.getContext('2d')!;
  const k = Math.floor(Math.min(cv.width / HOUSE_W, cv.height / HOUSE_H));
  const ox = Math.floor((cv.width - HOUSE_W * k) / 2);
  const oy = Math.floor((cv.height - HOUSE_H * k) / 2);
  g.fillStyle = '#120c08';
  g.fillRect(0, 0, cv.width, cv.height);
  const hd = generateHouse();
  for (let y = 0; y < HOUSE_H; y++)
    for (let x = 0; x < HOUSE_W; x++) {
      const wall = hd.walls[y * HOUSE_W + x];
      const solid = !hd.tiles[y * HOUSE_W + x];
      g.fillStyle = wall ? '#d8c8a8' : solid ? '#5a3a24' : (x + y) % 2 ? '#7a5434' : '#6e4b2e';
      g.fillRect(ox + x * k, oy + y * k, k, k);
    }
  for (const s of SPOTS) {
    const used = posti[s.id];
    const on = s.id === sel;
    const pulse = on ? 0.55 + Math.sin(t * 6) * 0.35 : 1;
    g.fillStyle = used ? `rgba(255,209,102,${0.85 * pulse})` : `rgba(127,214,255,${(on ? 0.75 : 0.35) * pulse})`;
    g.fillRect(ox + s.x * k + 1, oy + s.y * k + 1, s.w * k - 2, s.h * k - 2);
    if (on) {
      g.strokeStyle = '#ffffff';
      g.lineWidth = 2;
      g.strokeRect(ox + s.x * k, oy + s.y * k, s.w * k, s.h * k);
    }
  }
}

export function carpenterDialog(parent: HTMLElement, p: Profile, hooks: CarpenterHooks) {
  let tab: 'compra' | 'sistema' = 'compra';
  let sel: string | null = FURNITURE[0].id;
  let spot: string | null = SPOTS[0].id;
  let raf = 0;
  const P = panel(parent, 'Bottega di Mastro Tullio', 'carp-panel', () => {
    cancelAnimationFrame(raf);
    hooks.onClose();
  });
  const casa = () => (p.casa ??= { visite: 0, mobili: [], posti: {} });
  const plan = h('canvas', { class: 'house-plan', width: 312, height: 228 });
  const anim = () => {
    housePlan(plan, casa().posti ?? {}, tab === 'sistema' ? spot : null, performance.now() / 1000);
    raf = requestAnimationFrame(anim);
  };
  const render = () => {
    P.sub.replaceChildren(coinIcon(), fmt(hooks.coins()));
    tabBar(P.tabs, [['compra', 'Compra'], ['sistema', `Sistema in casa (${Object.keys(casa().posti ?? {}).length}/${SPOTS.length})`]], tab, (k) => ((tab = k as typeof tab), render()));
    P.left.textContent = '';
    P.right.textContent = '';
    if (tab === 'compra') {
      FURNITURE.forEach((f, i) => {
        const owned = casa().mobili.includes(f.id);
        const locked = f.boss && !p.bosses.includes(f.boss);
        P.left.append(row({ icon: furnIcon(f), name: locked ? 'Trofeo misterioso' : f.name, sub: locked ? 'Sconfiggi il suo boss' : bonusLines(f).join(' · '), tag: owned ? 'tuo' : locked ? '🔒' : coins(f.price), on: sel === f.id, dim: !!locked, onclick: () => (play('tap'), (sel = f.id), render()), delay: Math.min(i, 20) * 15 }));
      });
      const f = FURN_BY_ID[sel ?? ''];
      if (!f) return;
      const owned = casa().mobili.includes(f.id);
      const locked = f.boss && !p.bosses.includes(f.boss);
      P.right.append(
        h('div', { class: 'x-big' }, furnIcon(f), h('div', null, h('b', null, locked ? 'Trofeo misterioso' : f.name), h('small', null, owned ? 'Già tuo' : locked ? 'Bloccato' : `${fmt(f.price)} monete`))),
        h('p', { class: 'inv-desc' }, locked ? 'Tullio monta su uno scudo la testa di un boss. Prima però devi sconfiggerlo.' : f.desc),
        h('ul', { class: 'inv-fx' }, bonusLines(f).map((l) => h('li', null, l)), f.bonus ? h('li', null, 'Il bonus vale per tutta la squadra finché il mobile è in casa') : null),
        h(
          'div',
          { class: 'inv-actions' },
          owned
            ? h('button', { class: 'btn', type: 'button', onclick: () => (play('tap'), (tab = 'sistema'), render()) }, 'Sistemalo in casa')
            : h('button', { class: 'btn primary', type: 'button', disabled: !!locked, onclick: () => {
                const err = hooks.buy(f);
                if (err) P.note(err);
                else P.note(`${f.name}: Tullio lo porta a casa tua`, true);
                render();
              } }, h('span', null, 'Compra · ', coinIcon(), fmt(f.price))),
        ),
      );
    } else {
      const posti = casa().posti ?? {};
      SPOTS.forEach((s, i) => {
        const f = FURN_BY_ID[posti[s.id] ?? ''];
        P.left.append(row({ icon: f ? furnIcon(f) : undefined, name: s.name, sub: f ? f.name : 'Libero', on: spot === s.id, onclick: () => (play('tap'), (spot = s.id), render()), delay: i * 15 }));
      });
      const s = SPOTS.find((x) => x.id === spot)!;
      const cur = posti[s.id];
      const free = casa().mobili.filter((id) => !Object.values(posti).includes(id));
      P.right.append(
        plan,
        h('p', { class: 'x-hint' }, cur ? `Qui c’è: ${FURN_BY_ID[cur].name}` : 'Posto libero: scegli cosa metterci.'),
        h(
          'div',
          { class: 'carp-choices' },
          cur ? h('button', { class: 'btn tiny ghost', type: 'button', onclick: () => (hooks.place(s.id, null), play('tap'), render()) }, 'Togli') : null,
          free.length
            ? free.map((id) => h('button', { class: 'btn tiny', type: 'button', onclick: () => (hooks.place(s.id, id), play('equip'), P.note(`${FURN_BY_ID[id].name} sistemato`, true), render()) }, FURN_BY_ID[id].name))
            : h('small', null, casa().mobili.length ? 'Tutti i tuoi mobili sono già in casa.' : 'Non hai ancora mobili: comprali nella scheda Compra.'),
        ),
      );
    }
  };
  render();
  anim();
}

/** Icona di un mobile: una tessera col colore del legno (o del boss) e il suo segno. */
function furnIcon(f: FurnDef): HTMLElement {
  const glyph: Record<string, string> = { rastrelliera: '⚔', manichino: '⛨', acquario: '◈', statua: '♞', organo: '♫', braciere: '♨', libreria: '▤', candelabro: '♆', pianta: '❀', poltrona: '♛', botti: '◍', casse: '▦', trofeo: '☠' };
  return h('span', { class: 'furn-ic', style: `--c1:${f.color ?? '#6a4428'}` }, glyph[f.kind] ?? '■');
}

// ───────────────────────── mercante misterioso / carovaniere ─────────────────────────

export interface Offer2 {
  id: string;
  name: string;
  desc: string;
  price: number;
  icon: string;
  color?: string;
  sold?: boolean;
}

export function offerDialog(parent: HTMLElement, title: string, intro: string, hooks: { offers(): Offer2[]; coins(): number; buy(id: string): string | null; onClose(): void }) {
  const P = panel(parent, title, 'offer-panel', hooks.onClose);
  let sel: string | null = null;
  const render = () => {
    P.sub.replaceChildren(coinIcon(), fmt(hooks.coins()));
    P.tabs.textContent = '';
    P.left.textContent = '';
    const offers = hooks.offers();
    sel ??= offers[0]?.id ?? null;
    offers.forEach((o, i) => P.left.append(row({ icon: o.icon, name: o.name, sub: o.desc, tag: o.sold ? 'venduto' : coins(o.price), color: o.color, on: sel === o.id, dim: o.sold, onclick: () => (play('tap'), (sel = o.id), render()), delay: i * 20 })));
    P.right.textContent = '';
    const o = offers.find((x) => x.id === sel);
    P.right.append(h('p', { class: 'x-lore' }, `“${intro}”`));
    if (!o) return;
    P.right.append(
      h('div', { class: 'x-big', style: o.color ? `--rc:${o.color}` : '' }, h('img', { src: o.icon, alt: '' }), h('div', null, h('b', null, o.name), h('small', null, `${fmt(o.price)} monete`))),
      h('p', { class: 'inv-desc' }, o.desc),
      h('div', { class: 'inv-actions' }, h('button', { class: 'btn primary', type: 'button', disabled: !!o.sold, onclick: () => {
        const err = hooks.buy(o.id);
        if (err) P.note(err);
        else P.note(`${o.name}: tuo!`, true);
        render();
      } }, o.sold ? 'Venduto' : 'Compra')),
    );
  };
  render();
}

// ───────────────────────── pesca ─────────────────────────

export interface FishHooks {
  /** il pesce che abboccherà (deciso prima, per sapere quanto è difficile) */
  fish: string;
  window: number;
  /** quanto è grosso per la sua specie (0-1): sopra 0,6 si sente che tira forte */
  big?: number;
  done(ok: boolean): void;
}

/**
 * Minigioco della pesca. Tre momenti: si lancia (il galleggiante vola e cade in acqua), si aspetta
 * (il galleggiante dondola, ogni tanto un falso tocco), poi abbocca: "!" e si tocca subito. Infine la
 * barra: un ago va avanti e indietro e bisogna fermarlo nella zona verde. Tocco, spazio, J o invio.
 */
export function fishingGame(parent: HTMLElement, hooks: FishHooks) {
  const cv = h('canvas', { class: 'fish-cv', width: 320, height: 180 });
  const tip = h('p', { class: 'fish-tip' }, 'Lancio…');
  const meter = h('div', { class: 'fish-meter' }, h('i', { class: 'zone' }), h('i', { class: 'needle' }));
  const zone = meter.children[0] as HTMLElement;
  const needle = meter.children[1] as HTMLElement;
  meter.hidden = true;
  const box = h('div', { class: 'fish-overlay' }, h('div', { class: 'fish-card' }, cv, tip, meter, h('small', null, 'Tocca lo schermo (o spazio) al momento giusto')));
  parent.append(box);
  const g = cv.getContext('2d')!;
  type Phase = 'lancio' | 'attesa' | 'abbocca' | 'barra' | 'fine';
  let phase: Phase = 'lancio';
  let t = 0;
  let wait = 1.6 + Math.random() * 2.6;
  let nibble = 0;
  let pos = 0;
  let dir = 1;
  const w = hooks.window;
  const z0 = 0.2 + Math.random() * (0.8 - w - 0.2);
  zone.style.left = `${z0 * 100}%`;
  zone.style.width = `${w * 100}%`;
  const speed = 0.9 + (0.26 - w) * 5;
  let last = performance.now();
  let raf = 0;
  let result: boolean | null = null;
  const ripples: { x: number; y: number; r: number; a: number }[] = [];
  const end = (ok: boolean) => {
    if (phase === 'fine') return;
    phase = 'fine';
    result = ok;
    tip.textContent = ok ? 'Preso!' : 'È scappato…';
    tip.classList.add(ok ? 'good' : 'bad');
    play(ok ? 'pescato' : 'scappato');
    setTimeout(() => {
      cancelAnimationFrame(raf);
      window.removeEventListener('keydown', onKey, true);
      box.remove();
      hooks.done(ok);
    }, ok ? 900 : 800);
  };
  const press = () => {
    if (phase === 'attesa') {
      // troppo presto: il pesce si spaventa
      tip.textContent = 'Troppo presto!';
      end(false);
    } else if (phase === 'abbocca') {
      phase = 'barra';
      t = 0;
      meter.hidden = false;
      tip.textContent = (hooks.big ?? 0) > 0.6 ? 'Tira fortissimo, è grosso! Fermalo nel verde!' : 'Fermalo nel verde!';
      play('tap');
    } else if (phase === 'barra') {
      end(pos >= z0 && pos <= z0 + w);
    }
  };
  const onKey = (e: KeyboardEvent) => {
    const k = e.key.toLowerCase();
    if (k === ' ' || k === 'j' || k === 'enter' || k === 'f') {
      e.preventDefault();
      e.stopPropagation();
      press();
    } else if (k === 'escape') {
      e.preventDefault();
      e.stopPropagation();
      end(false);
    }
  };
  window.addEventListener('keydown', onKey, true);
  box.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    press();
  });
  play('lancio-lenza');
  const BX = 200;
  const BY = 112;
  const draw = (now: number) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    t += dt;
    // acqua: fasce di blu con riflessi che scorrono
    const gr = g.createLinearGradient(0, 40, 0, 180);
    gr.addColorStop(0, '#1e3a5a');
    gr.addColorStop(1, '#0a1828');
    g.fillStyle = '#2a4a2a';
    g.fillRect(0, 0, 320, 40);
    g.fillStyle = '#3a5a32';
    for (let x = 0; x < 320; x += 6) g.fillRect(x, 34 + Math.sin(x * 0.3) * 3, 4, 8);
    g.fillStyle = gr;
    g.fillRect(0, 40, 320, 140);
    g.fillStyle = 'rgba(160,210,255,0.18)';
    for (let i = 0; i < 14; i++) {
      const y = 50 + ((i * 37) % 120);
      const x = ((i * 71 + now * 0.02) % 360) - 40;
      g.fillRect(Math.round(x), y, 18 + (i % 3) * 8, 1);
    }
    // il galleggiante: vola nel lancio, poi dondola; quando abbocca va sotto
    let bx = BX;
    let by = BY;
    if (phase === 'lancio') {
      const f = Math.min(1, t / 0.6);
      bx = 30 + (BX - 30) * f;
      by = 20 + (BY - 20) * f - Math.sin(f * Math.PI) * 60;
      if (f >= 1) {
        phase = 'attesa';
        t = 0;
        tip.textContent = 'Aspetta che abbocchi…';
        ripples.push({ x: BX, y: BY, r: 2, a: 1 });
      }
    } else if (phase === 'attesa') {
      by += Math.sin(t * 3) * 1.5;
      nibble -= dt;
      if (nibble <= 0 && Math.random() < dt * 0.8) {
        nibble = 0.6;
        ripples.push({ x: BX, y: BY, r: 2, a: 0.6 });
      }
      if (nibble > 0.4) by += 2;
      if (t > wait) {
        phase = 'abbocca';
        t = 0;
        tip.textContent = '! ABBOCCA ! Tocca ora!';
        tip.classList.add('alert');
        play('abbocca');
        for (let i = 0; i < 3; i++) ripples.push({ x: BX, y: BY, r: 2 + i * 4, a: 1 });
      }
    } else if (phase === 'abbocca') {
      by += 6 + Math.sin(t * 30) * 2;
      if (Math.random() < dt * 10) ripples.push({ x: BX + (Math.random() - 0.5) * 10, y: BY, r: 2, a: 0.8 });
      // un attimo per reagire, poi scappa
      if (t > 0.95) {
        tip.textContent = 'Troppo tardi!';
        end(false);
      }
    } else if (phase === 'barra') {
      tip.classList.remove('alert');
      const pullK = 1 + (hooks.big ?? 0) * 1.6;
      by += 5 + Math.sin(t * 18) * 3 * pullK;
      bx += Math.sin(t * 5) * 8 * pullK;
      pos += dir * speed * dt;
      if (pos > 1) (pos = 1), (dir = -1);
      if (pos < 0) (pos = 0), (dir = 1);
      needle.style.left = `${pos * 100}%`;
      if (Math.random() < dt * 14) ripples.push({ x: bx + (Math.random() - 0.5) * 16, y: by - 4, r: 2, a: 0.9 });
      // il pesce si stanca: dopo un po' se ne va
      if (t > 6) {
        tip.textContent = 'Ha spezzato la lenza…';
        end(false);
      }
    } else if (phase === 'fine' && result) {
      // il pesce salta fuori dall'acqua
      by -= Math.min(40, t * 0);
    }
    // cerchi nell'acqua
    for (let i = ripples.length - 1; i >= 0; i--) {
      const r = ripples[i];
      r.r += dt * 26;
      r.a -= dt * 0.9;
      if (r.a <= 0) {
        ripples.splice(i, 1);
        continue;
      }
      g.strokeStyle = `rgba(200,230,255,${r.a * 0.7})`;
      g.lineWidth = 1;
      g.beginPath();
      g.ellipse(r.x, r.y, r.r, r.r * 0.35, 0, 0, Math.PI * 2);
      g.stroke();
    }
    // lenza dalla canna (in alto a sinistra) al galleggiante, un po' curva
    g.strokeStyle = 'rgba(240,240,240,0.7)';
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(10, 0);
    g.quadraticCurveTo((10 + bx) / 2, phase === 'barra' ? by - 40 : by - 70, bx, by - 6);
    g.stroke();
    g.fillStyle = '#5a3a1a';
    g.fillRect(0, 0, 14, 6);
    // galleggiante rosso e bianco
    g.fillStyle = '#ffffff';
    g.fillRect(Math.round(bx) - 3, Math.round(by) - 8, 6, 4);
    g.fillStyle = '#e8384f';
    g.fillRect(Math.round(bx) - 3, Math.round(by) - 4, 6, 4);
    g.fillStyle = '#1a1a1a';
    g.fillRect(Math.round(bx), Math.round(by) - 11, 1, 3);
    if (phase === 'fine' && result) {
      // il pesce preso, che guizza sopra l'acqua
      const img = fishImg(hooks.fish);
      if (img.complete) g.drawImage(img, BX - 24, 40 - Math.sin(Math.min(1, t * 2) * Math.PI) * 10, 48, 48);
    }
    raf = requestAnimationFrame(draw);
  };
  raf = requestAnimationFrame(draw);
}

const fishImgs = new Map<string, HTMLImageElement>();
function fishImg(id: string): HTMLImageElement {
  let im = fishImgs.get(id);
  if (!im) {
    im = new Image();
    im.src = itemIcon(id);
    fishImgs.set(id, im);
  }
  return im;
}

// ───────────────────────── pesce preso ─────────────────────────

export interface CatchInfo {
  c: Catch;
  record: boolean;
  first: boolean;
}

/** Il pesce appena preso, appeso all'amo in 3D, con nome, rarità, peso e due righe su di lui. */
export function catchReveal(parent: HTMLElement, info: CatchInfo, done: () => void) {
  const it = ITEM_BY_ID[info.c.id];
  const col = RARITY_ITEM_COLOR[it.rarity];
  const prev = catchPreview(info.c.id, info.c.kg, col, 200, 150);
  let closed = false;
  const close = () => {
    if (closed) return;
    closed = true;
    window.removeEventListener('keydown', onKey, true);
    prev?.dispose();
    box.remove();
    done();
  };
  const onKey = (e: KeyboardEvent) => {
    if (['Escape', 'Enter', ' ', 'f', 'F', 'j', 'J'].includes(e.key)) {
      e.preventDefault();
      e.stopPropagation();
      close();
    }
  };
  // i tasti del minigioco appena finito non devono chiudere subito la scheda
  setTimeout(() => !closed && window.addEventListener('keydown', onKey, true), 450);
  const badges = [info.record && !info.first ? h('span', { class: 'catch-badge rec' }, 'Nuovo record!') : null, info.first ? h('span', { class: 'catch-badge new' }, 'Nuovo nel catalogo!') : null].filter(Boolean);
  const box = h(
    'div',
    { class: 'modal-back catch-back' },
    h(
      'div',
      { class: `modal catch-card r-${it.rarity}`, role: 'dialog', 'aria-label': `Pescato: ${it.name}`, style: `--rc:${col}` },
      h('div', { class: 'catch-stage' }, prev ? prev.canvas : h('img', { class: 'catch-img', src: itemIcon(info.c.id), alt: '' })),
      h(
        'div',
        { class: 'catch-info' },
        h('p', { class: 'catch-kicker' }, info.record && !info.first ? 'Che pesce!' : 'Preso!'),
        h('h2', { class: 'catch-name' }, it.name),
        h('span', { class: 'catch-rar' }, FISH_RARITY[it.rarity]),
        h('div', { class: 'catch-kg' }, h('b', null, fmtKg(info.c.kg)), h('small', null, sizeLabel(info.c.id, info.c.kg))),
        badges.length ? h('div', { class: 'catch-badges' }, badges) : null,
        h('p', { class: 'catch-desc' }, it.desc),
        h('p', { class: 'catch-hint' }, `Da Nerino il pescivendolo vale ${fishValue(info.c.id, info.c.kg)} monete`),
        h('button', { class: 'btn primary', type: 'button', onclick: () => (play('tap'), close()) }, 'Nella cesta'),
      ),
    ),
  );
  parent.append(box);
  play(it.rarity >= 3 ? 'leggendaria' : it.rarity >= 2 ? 'epica' : 'rara');
}

// ───────────────────────── pescivendolo ─────────────────────────

export interface FishMarketHooks {
  /** i pesci nella cesta, già in pari con la bisaccia */
  bag(): Catch[];
  /** vende i pesci indicati (per posizione nella cesta); ritorna le monete guadagnate */
  sell(list: Catch[]): number;
  records(): Record<string, number>;
  caught(): Record<string, number>;
  onClose(): void;
}

/** Nerino: vende il pescato (più pesa più vale) e tiene il catalogo dei pesci, solo da lui. */
export function fishMarketDialog(parent: HTMLElement, hooks: FishMarketHooks, start: 'vendi' | 'catalogo' = 'vendi') {
  let tab = start;
  let sel = 0;
  let selFish: string = FISH[0].id;
  const P = panel(parent, 'Pescheria di Nerino', 'fish-market', hooks.onClose);
  const render = () => {
    tabBar(P.tabs, [['vendi', `Vendi il pescato (${hooks.bag().length})`], ['catalogo', `Catalogo (${FISH.filter((f) => hooks.caught()[f.id]).length}/${FISH.length})`]], tab, (k) => ((tab = k as typeof tab), render()));
    P.left.textContent = '';
    P.right.textContent = '';
    if (tab === 'vendi') {
      P.sub.textContent = 'Più è pesante, più lo pago: tocca un pesce per vederlo, poi vendilo';
      const bag = [...hooks.bag()].sort((a, b) => fishValue(b.id, b.kg) - fishValue(a.id, a.kg));
      if (!bag.length) {
        P.left.append(h('p', { class: 'x-empty' }, 'La cesta è vuota.'));
        P.right.append(h('p', { class: 'inv-desc' }, 'Vai a pescare in un lago o in un fiume e torna qui: Nerino paga bene i pesci grossi.'));
        return;
      }
      sel = Math.min(sel, bag.length - 1);
      bag.forEach((c, i) => {
        const it = ITEM_BY_ID[c.id];
        P.left.append(row({ icon: itemIcon(c.id), name: it.name, sub: `${fmtKg(c.kg)} · ${sizeLabel(c.id, c.kg)}`, tag: coins(fishValue(c.id, c.kg)), color: RARITY_ITEM_COLOR[it.rarity], on: i === sel, onclick: () => (play('tap'), (sel = i), render()), delay: i * 12 }));
      });
      const c = bag[sel];
      const it = ITEM_BY_ID[c.id];
      const total = bag.reduce((n, x) => n + fishValue(x.id, x.kg), 0);
      const rec = hooks.records()[c.id] ?? 0;
      P.right.append(
        h('div', { class: 'x-big', style: `--rc:${RARITY_ITEM_COLOR[it.rarity]}` }, h('img', { src: itemIcon(c.id), alt: '' }), h('div', null, h('b', null, it.name), h('small', null, `${FISH_RARITY[it.rarity]} · ${fmtKg(c.kg)}`))),
        h('p', { class: 'inv-desc' }, `${sizeLabel(c.id, c.kg)} per la sua specie (da ${fmtKg(FISH_DEF[c.id].min)} a ${fmtKg(FISH_DEF[c.id].max)}).${rec ? ` Il tuo record: ${fmtKg(rec)}.` : ''}`),
        h(
          'div',
          { class: 'inv-actions' },
          h('button', { class: 'btn primary', type: 'button', onclick: () => {
            const got = hooks.sell([c]);
            P.note(`+${got} monete`, true);
            render();
          } }, 'Vendi ', coins(fishValue(c.id, c.kg))),
          h('button', { class: 'btn', type: 'button', onclick: () => {
            const got = hooks.sell(bag);
            P.note(`Tutto venduto: +${got} monete`, true);
            render();
          } }, 'Vendi tutti ', coins(total)),
        ),
      );
      return;
    }
    P.sub.textContent = 'Ogni specie che peschi viene segnata qui col suo peso record';
    const caught = hooks.caught();
    const recs = hooks.records();
    for (let r = 0; r < 4; r++) {
      const list = FISH.filter((f) => ITEM_BY_ID[f.id].rarity === r);
      if (!list.length) continue;
      P.left.append(h('p', { class: 'x-section', style: `--rc:${RARITY_ITEM_COLOR[r]}` }, `${FISH_RARITY[r]} · ${list.filter((f) => caught[f.id]).length}/${list.length}`));
      for (const f of list) {
        const it = ITEM_BY_ID[f.id];
        const got = (caught[f.id] ?? 0) > 0;
        P.left.append(
          row({
            icon: got ? itemIcon(f.id) : h('img', { src: itemIcon(f.id), alt: '', class: 'shadow' }),
            name: got ? it.name : '???',
            sub: got ? `Record ${recs[f.id] ? fmtKg(recs[f.id]) : '—'} · presi ${caught[f.id]}` : f.where,
            color: RARITY_ITEM_COLOR[r],
            on: selFish === f.id,
            dim: !got,
            onclick: () => (play('tap'), (selFish = f.id), render()),
          }),
        );
      }
    }
    const f = FISH_DEF[selFish];
    const it = ITEM_BY_ID[f.id];
    const got = (caught[f.id] ?? 0) > 0;
    P.right.append(
      h('div', { class: 'x-big', style: `--rc:${RARITY_ITEM_COLOR[it.rarity]}` }, h('img', { src: itemIcon(f.id), alt: '', class: got ? '' : 'shadow' }), h('div', null, h('b', null, got ? it.name : '???'), h('small', null, FISH_RARITY[it.rarity]))),
      h('p', { class: 'inv-desc' }, got ? it.desc : 'Non l’hai ancora pescato. Nerino ti dice solo dove cercarlo.'),
      h(
        'ul',
        { class: 'inv-fx' },
        h('li', null, `Dove: ${f.where}`),
        h('li', null, `Peso: da ${fmtKg(f.min)} a ${fmtKg(f.max)}`),
        got ? h('li', null, `Il tuo record: ${recs[f.id] ? fmtKg(recs[f.id]) : '—'} · presi: ${caught[f.id]}`) : null,
        h('li', null, `Valore: da ${fishValue(f.id, f.min)} a ${fishValue(f.id, f.max)} monete`),
      ),
    );
  };
  render();
}

export { GEAR };
