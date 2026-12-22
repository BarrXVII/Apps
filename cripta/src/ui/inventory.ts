// Bisaccia: griglia di caselle che scorre (solo lei), dettaglio fisso a destra con Usa/Getta,
// barre di fame e resistenza e i potenziamenti attivi. E il baule: bottino accanto alla bisaccia.
import { INV_SLOTS, ITEM_BY_ID, KIND_LABEL, RARITY_ITEM_COLOR, effectLines, type ItemKind, type Loot, type Needs, type Stack } from '../game/items';
import { GEAR_BY_ID, SLOTS, SLOT_NAME, gearScore, type GearSlot } from '../game/gear';
import { RARITY_COLOR, type HeroDef, type Stats } from '../game/heroes';
import { heroPreview, type HeroPreview } from '../render/preview';
import { portrait } from '../render/portraits';
import { play } from '../audio';
import { coinIcon, h, guideLine } from './dom';
import { gearIcon, itemIcon } from './icons';

export interface EquipHero {
  id: string;
  def: HeroDef;
  skin: string;
  arma?: string;
  worn: Partial<Record<GearSlot, string>>;
  stats?: Stats;
}

export interface InvHooks {
  inv: () => Stack[];
  /** pozioni rosse (tasto della pozione) */
  potions: () => number;
  maxPotions: number;
  needs: () => Needs;
  /** null se va bene, sennò il motivo */
  use: (id: string) => string | null;
  drop: (id: string) => void;
  sort: () => void;
  /** da che scheda si apre */
  start?: 'bag' | 'equip';
  team: () => EquipHero[];
  /** l'eroe in campo (si parte da lui) */
  activeHero: () => string;
  /** indossa (id) o toglie (null): null se va bene, sennò il motivo */
  equip: (heroId: string, slot: GearSlot, id: string | null) => string | null;
  /** l'armatura si vede addosso all'eroe mentre giochi (gli effetti restano comunque) */
  showGear: () => boolean;
  setShowGear: (on: boolean) => void;
  /** le skin possedute di un eroe (le nuove segnate) e il cambio */
  skins: (heroId: string) => { id: string; name: string; rarity: string; isNew: boolean }[];
  setSkin: (heroId: string, skinId: string) => void;
  /** le skin dell'eroe sono state viste: non più "Nuova!" */
  seenSkins: (heroId: string) => void;
  /** la sacca dei materiali della forgia (non occupa caselle) */
  mats?: () => Stack[];
  /** in due: apre lo scambio con l'amico */
  trade?: () => void;
  onClose: () => void;
}

type Tab = 'tutto' | ItemKind;
const TABS: [Tab, string][] = [
  ['tutto', 'Tutto'],
  ['equip', 'Armature'],
  ['pozione', 'Pozioni'],
  ['cibo', 'Cibo'],
  ['bevanda', 'Bevande'],
  ['materiale', 'Materiali'],
];

function slotEl(id: string, n: number, on: boolean, onclick: () => void, delay = 0) {
  const it = ITEM_BY_ID[id];
  return h(
    'button',
    { class: `inv-slot r${it.rarity}${on ? ' on' : ''}`, type: 'button', onclick, title: it.name, style: `animation-delay:${delay}ms` },
    h('img', { src: itemIcon(id), alt: '' }),
    n > 1 ? h('b', null, String(n)) : null,
  );
}

function bars(n: Needs) {
  const bar = (cls: string, label: string, v: number) =>
    h('div', { class: `need ${cls}${v < 25 ? ' low' : ''}` }, h('span', null, label), h('i', null, h('em', { style: `width:${Math.round(v)}%` })), h('b', null, String(Math.round(v))));
  return h(
    'div',
    { class: 'inv-needs' },
    bar('sta', 'Resistenza', n.sta),
    bar('hunger', 'Fame', n.hunger),
    bar('thirst', 'Sete', n.thirst),
    n.boosts.length
      ? h(
          'div',
          { class: 'inv-boosts' },
          n.boosts.map((b) => h('span', { style: `--c:${b.color}` }, `${b.name} ${Math.ceil(b.t)}s`)),
        )
      : null,
  );
}

function detailEl(id: string | null, count: number, actions: Node | null) {
  if (!id) return h('div', { class: 'inv-detail empty' }, h('p', null, 'Tocca un oggetto per vederlo.'));
  const it = ITEM_BY_ID[id];
  return h(
    'div',
    { class: 'inv-detail', style: `--rc:${RARITY_ITEM_COLOR[it.rarity]}` },
    h('div', { class: 'inv-detail-head' }, h('img', { src: itemIcon(id), alt: '' }), h('div', null, h('b', null, it.name), h('small', null, `${KIND_LABEL[it.kind]} · ×${count}`))),
    h('p', { class: 'inv-desc' }, it.desc),
    h('ul', { class: 'inv-fx' }, effectLines(it).map((l) => h('li', null, l))),
    actions,
  );
}

/** La bisaccia. */
export function inventoryDialog(parent: HTMLElement, hooks: InvHooks) {
  let tab: Tab = 'tutto';
  let sel: string | null = null;
  let mode: 'bag' | 'equip' = hooks.start ?? 'bag';
  // equipaggiamento: eroe scelto, posto scelto, pezzo della bisaccia scelto
  let eqHero = hooks.activeHero();
  let eqSlot: GearSlot | null = null;
  let eqItem: string | null = null;
  let preview: HeroPreview | null = null;
  let shownHero = '';
  const close = () => {
    box.remove();
    window.removeEventListener('keydown', onKey, true);
    clearInterval(timer);
    preview?.dispose();
    preview = null;
    hooks.onClose();
  };
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape' || e.key.toLowerCase() === 'i') {
      e.preventDefault();
      e.stopPropagation();
      close();
    }
  };
  window.addEventListener('keydown', onKey, true);
  const tabs = h('div', { class: 'inv-tabs' });
  const grid = h('div', { class: 'inv-grid' });
  const side = h('div', { class: 'inv-side' });
  const needsWrap = h('div', null);
  const count = h('span', { class: 'inv-count' });
  const items = (): Stack[] => {
    const list: Stack[] = [];
    if (hooks.potions() > 0) list.push({ id: 'pozione', n: hooks.potions() });
    for (const s of hooks.inv()) list.push(s);
    return list;
  };
  const total = (id: string) => (ITEM_BY_ID[id]?.kind === 'materiale' ? (hooks.mats?.() ?? []) : items()).reduce((a, s) => a + (s.id === id ? s.n : 0), 0);
  const modeBar = h('div', { class: 'inv-modes' });
  const guide = guideLine();
  const sortBtn = h(
    'button',
    {
      class: 'btn tiny',
      type: 'button',
      onclick: () => {
        hooks.sort();
        play('tap');
        render(true);
      },
    },
    'Riordina',
  );
  const bagBody = h('div', { class: 'inv-body' }, h('div', { class: 'inv-left' }, tabs, grid), side);
  const eqBody = h('div', { class: 'eq-body' });
  const setMode = (m: 'bag' | 'equip') => {
    if (mode === m) return;
    mode = m;
    play('tap');
    render(true);
  };
  const render = (anim = false) => {
    modeBar.textContent = '';
    modeBar.append(
      h('button', { class: `inv-mode${mode === 'bag' ? ' on' : ''}`, type: 'button', onclick: () => setMode('bag') }, 'Bisaccia'),
      h('button', { class: `inv-mode${mode === 'equip' ? ' on' : ''}`, type: 'button', onclick: () => setMode('equip') }, 'Equipaggiamento'),
    );
    bagBody.hidden = mode !== 'bag';
    needsWrap.hidden = mode !== 'bag';
    sortBtn.hidden = mode !== 'bag';
    eqBody.hidden = mode !== 'equip';
    if (mode === 'equip') {
      renderEquip(anim);
      const pick = eqItem ? GEAR_BY_ID[eqItem] : null;
      if (pick) guide.set(`Premi «Indossa» (o tocca di nuovo ${pick.name}) per metterlo addosso`, 3);
      else if (eqSlot) guide.set(`Scegli un pezzo per ${SLOT_NAME[eqSlot].toLowerCase()}: ▲ vuol dire che è migliore di quello che porta`, 2);
      else guide.set('Tocca un posto attorno all’eroe (elmo, armatura…) per vedere i pezzi adatti', 1);
      return;
    }
    grid.classList.toggle('still', !anim);
    tabs.textContent = '';
    for (const [t, label] of TABS)
      tabs.append(
        h(
          'button',
          {
            class: `inv-tab${tab === t ? ' on' : ''}`,
            type: 'button',
            onclick: () => {
              tab = t;
              play('tap');
              render(true);
            },
          },
          label,
        ),
      );
    const all = items();
    if (sel && !total(sel)) sel = null;
    grid.textContent = '';
    // i materiali stanno nella loro sacca: si vedono solo nella loro scheda
    const shown = tab === 'materiale' ? (hooks.mats?.() ?? []) : all.filter((s) => tab === 'tutto' || ITEM_BY_ID[s.id].kind === tab);
    shown.forEach((s, i) =>
      grid.append(
        slotEl(
          s.id,
          s.n,
          sel === s.id,
          () => {
            sel = s.id;
            play('tap');
            render();
          },
          anim ? i * 18 : 0,
        ),
      ),
    );
    // caselle vuote: si vede quanto spazio resta
    const free = tab === 'tutto' ? Math.max(0, INV_SLOTS - hooks.inv().length) : 0;
    for (let i = 0; i < free; i++) grid.append(h('span', { class: 'inv-slot void' }));
    if (!shown.length && tab === 'materiale') grid.append(h('p', { class: 'journal-empty' }, 'Ancora niente: picchia le vene di minerale nel mondo, sconfiggi mostri e apri bauli. Gualtiero li usa alla forgia.'));
    else if (!shown.length && tab !== 'tutto') grid.append(h('p', { class: 'journal-empty' }, 'Niente di questo tipo.'));
    count.classList.remove('hot');
    count.textContent = tab === 'materiale' ? 'I materiali della forgia stanno in una sacca a parte: non occupano caselle' : `${hooks.inv().length}/${INV_SLOTS} caselle · pozioni ${hooks.potions()}/${hooks.maxPotions}`;
    side.textContent = '';
    let actions: HTMLElement | null = null;
    if (sel && ITEM_BY_ID[sel].kind === 'materiale') {
      actions = null;
    } else if (sel && ITEM_BY_ID[sel].gear) {
      const g = ITEM_BY_ID[sel].gear!;
      actions = h(
        'div',
        { class: 'inv-actions' },
        h(
          'button',
          {
            class: 'btn primary',
            type: 'button',
            onclick: () => {
              eqItem = g.id;
              eqSlot = g.slot;
              setMode('equip');
            },
          },
          'Indossa…',
        ),
      );
    } else if (sel) {
      const id = sel;
      const it = ITEM_BY_ID[id];
      actions = h(
        'div',
        { class: 'inv-actions' },
        h(
          'button',
          {
            class: 'btn primary',
            type: 'button',
            onclick: () => {
              const err = hooks.use(id);
              if (err) {
                flash(err);
                play('tap');
                return;
              }
              render();
            },
          },
          it.kind === 'cibo' ? 'Mangia' : 'Bevi',
        ),
        id === 'pozione'
          ? null
          : h(
              'button',
              {
                class: 'btn ghost',
                type: 'button',
                onclick: () => {
                  hooks.drop(id);
                  play('tap');
                  render();
                },
              },
              'Getta',
            ),
      );
    }
    side.append(detailEl(sel, sel ? total(sel) : 0, actions));
    if (!items().length) guide.set('La bisaccia è vuota: bauli, mostri e botteghe ti daranno cibo, bevande e pozioni');
    else if (!sel) guide.set('Tocca un oggetto per vedere cosa fa');
    else if (ITEM_BY_ID[sel].gear) guide.set('È un pezzo d’armatura: «Indossa…» ti porta all’equipaggiamento');
    else if (ITEM_BY_ID[sel].kind === 'materiale') guide.set('Materiale della forgia: portalo a Gualtiero, il fabbro del villaggio');
    else guide.set(`Premi «${ITEM_BY_ID[sel].kind === 'cibo' ? 'Mangia' : 'Bevi'}» per usarlo · «Getta» se ti serve spazio`);
    needsWrap.textContent = '';
    needsWrap.append(bars(hooks.needs()));
  };
  // ───── equipaggiamento: l'eroe in 3D al centro, i cinque posti attorno, i pezzi della bisaccia a destra ─────
  const fmt = (st: Stats | undefined) =>
    st
      ? [
          ['Vita', String(st.hp)],
          ['Attacco', String(st.atk)],
          ['Difesa', String(st.def)],
          ['Critico', `${Math.round(st.crit * 100)}%`],
        ]
      : [];
  const doEquip = (heroId: string, slot: GearSlot, id: string | null, label: string) => {
    const err = hooks.equip(heroId, slot, id);
    if (err) {
      flash(err);
      play('tap');
      return;
    }
    play('equip');
    const g = id ? GEAR_BY_ID[id] : null;
    flash(label);
    eqItem = null;
    render();
    // l'eroe rifatto con il pezzo nuovo addosso fa il salto con le scintille
    if (g) preview?.cheer(g.trim);
    // il posto appena cambiato fa un piccolo lampo
    const el = eqBody.querySelector(`[data-slot="${slot}"]`);
    el?.classList.add('flash');
  };
  let skinOpen = false;
  const renderEquip = (anim: boolean) => {
    const team = hooks.team();
    const hero = team.find((x) => x.id === eqHero) ?? team[0];
    if (!hero) return;
    eqHero = hero.id;
    if (!count.classList.contains('hot')) count.textContent = `${hero.def.name} · tocca un posto o un pezzo`;
    if (!preview) preview = heroPreview();
    const shown = hooks.showGear();
    const wornGear = shown ? SLOTS.map((s) => GEAR_BY_ID[hero.worn[s] ?? '']).filter(Boolean) : [];
    const key = `${hero.id}|${hero.skin}|${hero.arma ?? ''}|${wornGear.map((g) => g.id).join(',')}`;
    if (preview && shownHero !== key) {
      shownHero = key;
      preview.show(hero.def, hero.skin, hero.arma, wornGear);
    }
    eqBody.textContent = '';
    // schede degli eroi della squadra
    const heroes = h(
      'div',
      { class: 'eq-heroes' },
      team.map((x) =>
        h(
          'button',
          {
            class: `inv-tab${x.id === hero.id ? ' on' : ''}`,
            type: 'button',
            style: `--hc:${RARITY_COLOR[x.def.rarity]}`,
            onclick: () => {
              if (eqHero === x.id) return;
              eqHero = x.id;
              eqItem = null;
              play('tap');
              render(true);
            },
          },
          x.def.name,
          hooks.skins(x.id).some((k) => k.isNew) ? h('i', { class: 'eq-newdot', 'aria-label': 'skin nuova' }) : null,
        ),
      ),
    );
    const slotBtn = (s: GearSlot) => {
      const g = GEAR_BY_ID[hero.worn[s] ?? ''];
      const pickable = eqItem ? GEAR_BY_ID[eqItem]?.slot === s : false;
      return h(
        'button',
        {
          class: `eq-slot${eqSlot === s ? ' on' : ''}${g ? ` r${ITEM_BY_ID[g.id].rarity}` : ' empty'}${pickable ? ' target' : ''}`,
          type: 'button',
          'data-slot': s,
          title: SLOT_NAME[s],
          onclick: () => {
            play('tap');
            eqSlot = eqSlot === s && !eqItem ? null : s;
            eqItem = null;
            render();
          },
        },
        h('img', { src: g ? gearIcon(g.slot, g.color, g.trim, g.id) : gearIcon(s, '#3a3640', '#5a5664'), alt: '' }),
        h('small', null, SLOT_NAME[s]),
      );
    };
    const fig = h('div', { class: 'eq-figure' });
    // sopra il modello: armatura visibile o solo la skin (gli effetti dei pezzi restano)
    fig.append(
      h(
        'button',
        {
          class: `eq-look${shown ? ' on' : ''}`,
          type: 'button',
          role: 'switch',
          'aria-checked': String(shown),
          title: shown ? 'Si vede l’armatura: tocca per mostrare solo la skin' : 'Si vede solo la skin: tocca per mostrare l’armatura',
          onclick: () => {
            play('tap');
            hooks.setShowGear(!shown);
            flash(!shown ? 'Armatura visibile mentre giochi' : 'Solo la skin: gli effetti dei pezzi restano');
            render();
          },
        },
        h('i', null),
        shown ? 'Armatura visibile' : 'Solo skin',
      ),
    );
    // skin: un tasto con il conto delle nuove, che apre la fila dei vestiti sopra il modello
    const skins = hooks.skins(hero.id);
    const nNew = skins.filter((k) => k.isNew).length;
    const top = fig.lastElementChild as HTMLElement;
    fig.removeChild(top);
    fig.append(
      h(
        'div',
        { class: 'eq-figtop' },
        top,
        h(
          'button',
          {
            class: `eq-skinbtn${skinOpen ? ' on' : ''}${nNew ? ' hot' : ''}`,
            type: 'button',
            onclick: () => {
              play('tap');
              skinOpen = !skinOpen;
              render();
            },
          },
          `Skin ${skins.length}`,
          nNew ? h('b', null, 'Nuova!') : null,
        ),
      ),
    );
    if (skinOpen) {
      fig.append(
        h(
          'div',
          { class: 'eq-skins' },
          skins.map((k) =>
            h(
              'button',
              {
                class: `eq-skin r-${k.rarity}${hero.skin === k.id ? ' on' : ''}`,
                type: 'button',
                title: k.name,
                onclick: () => {
                  play('equip');
                  hooks.setSkin(hero.id, k.id);
                  flash(`${hero.def.name} indossa ${k.name}`);
                  render();
                  preview?.cheer('#ffd166');
                },
              },
              h('img', { src: portrait(hero.id, k.id), alt: '' }),
              h('small', null, k.name),
              k.isNew ? h('em', null, 'Nuova!') : null,
            ),
          ),
        ),
      );
      // guardate: la prossima volta non sono più nuove (il segno resta finché la fila è aperta)
      if (nNew) setTimeout(() => hooks.seenSkins(hero.id), 0);
    }
    if (preview) fig.append(preview.canvas);
    else fig.append(h('div', { class: 'eq-noprev' }, hero.def.name));
    const stats = h(
      'div',
      { class: 'eq-stats' },
      fmt(hero.stats).map(([k, v]) => h('span', null, h('small', null, k), h('b', null, v))),
    );
    const doll = h(
      'div',
      { class: 'eq-doll' },
      h('div', { class: 'eq-col' }, slotBtn('elmo'), slotBtn('armatura'), slotBtn('stivali')),
      h('div', { class: 'eq-mid' }, fig, stats),
      h('div', { class: 'eq-col' }, slotBtn('guanti'), slotBtn('anello')),
    );
    // a destra: i pezzi nella bisaccia (del posto scelto, o tutti) e la scheda
    const owned = hooks
      .inv()
      .filter((st) => ITEM_BY_ID[st.id]?.gear && (!eqSlot || ITEM_BY_ID[st.id].gear!.slot === eqSlot))
      .map((st) => ITEM_BY_ID[st.id].gear!)
      .sort((a, b) => SLOTS.indexOf(a.slot) - SLOTS.indexOf(b.slot) || gearScore(b) - gearScore(a));
    const list = h('div', { class: 'inv-grid mini eq-list' });
    list.classList.toggle('still', !anim);
    owned.forEach((g, i) => {
      const cur = GEAR_BY_ID[hero.worn[g.slot] ?? ''];
      const d = gearScore(g) - gearScore(cur);
      const b = slotEl(
        g.id,
        1,
        eqItem === g.id,
        () => {
          if (eqItem === g.id) doEquip(hero.id, g.slot, g.id, `${hero.def.name} indossa ${g.name}`);
          else {
            eqItem = g.id;
            play('tap');
            render();
          }
        },
        anim ? i * 25 : 0,
      );
      if (d > 0.004) b.append(h('i', { class: 'eq-up' }, '▲'));
      list.append(b);
    });
    if (!owned.length) list.append(h('p', { class: 'eq-none' }, eqSlot ? `Nessun pezzo per ${SLOT_NAME[eqSlot].toLowerCase()} nella bisaccia.` : 'Nessun pezzo nella bisaccia: si trovano nei bauli e dai boss.'));
    const detail = (() => {
      const g = eqItem ? GEAR_BY_ID[eqItem] : eqSlot ? GEAR_BY_ID[hero.worn[eqSlot] ?? ''] : undefined;
      if (!g) return h('div', { class: 'inv-detail empty' }, h('p', null, eqSlot ? `${SLOT_NAME[eqSlot]}: vuoto. Scegli un pezzo qui sopra.` : 'Tocca un posto attorno all’eroe o un pezzo: due tocchi su un pezzo lo indossano.'));
      const worn = hero.worn[g.slot] === g.id;
      const cur = GEAR_BY_ID[hero.worn[g.slot] ?? ''];
      const d = gearScore(g) - gearScore(cur);
      const it = ITEM_BY_ID[g.id];
      return h(
        'div',
        { class: 'inv-detail', style: `--rc:${RARITY_ITEM_COLOR[it.rarity]}` },
        h('div', { class: 'inv-detail-head' }, h('img', { src: gearIcon(g.slot, g.color, g.trim, g.id), alt: '' }), h('div', null, h('b', null, g.name), h('small', null, `${SLOT_NAME[g.slot]}${worn ? ' · indossato' : cur ? (d > 0.004 ? ' · ▲ meglio' : d < -0.004 ? ' · ▼ peggio' : ' · uguale') : ''}`))),
        h('ul', { class: 'inv-fx' }, effectLines(it).map((l) => h('li', null, l))),
        h(
          'div',
          { class: 'inv-actions' },
          worn
            ? h('button', { class: 'btn ghost', type: 'button', onclick: () => doEquip(hero.id, g.slot, null, `${g.name} torna nella bisaccia`) }, 'Togli')
            : h('button', { class: 'btn primary', type: 'button', onclick: () => doEquip(hero.id, g.slot, g.id, `${hero.def.name} indossa ${g.name}`) }, cur ? 'Sostituisci' : 'Indossa'),
        ),
      );
    })();
    eqBody.append(
      h('div', { class: 'eq-left' }, heroes, doll),
      h('div', { class: 'eq-right' }, h('h3', null, eqSlot ? `Pezzi: ${SLOT_NAME[eqSlot]}` : 'Pezzi nella bisaccia'), list, detail),
    );
  };
  const note = h('div', { class: 'inv-note' });
  let noteT = 0;
  const flash = (t: string) => {
    clearTimeout(noteT);
    // nell'equipaggiamento il messaggio prende il posto della riga in alto: niente sopra l'eroe
    if (mode === 'equip') {
      count.textContent = t;
      count.classList.add('hot');
      noteT = window.setTimeout(() => {
        count.classList.remove('hot');
        if (mode === 'equip') render();
      }, 1800);
      return;
    }
    note.textContent = t;
    note.classList.add('show');
    noteT = window.setTimeout(() => note.classList.remove('show'), 1600);
  };
  // fame, fiato e potenziamenti cambiano anche a finestra aperta (il gioco è in pausa, ma i numeri si aggiornano dopo l'uso)
  const timer = window.setInterval(() => {
    needsWrap.textContent = '';
    needsWrap.append(bars(hooks.needs()));
  }, 500);
  const box = h(
    'div',
    { class: 'modal-back' },
    h(
      'div',
      { class: 'modal inventory', role: 'dialog', 'aria-label': 'Bisaccia' },
      h('div', { class: 'inv-head' }, modeBar, count, hooks.trade ? h('button', { class: 'btn tiny', type: 'button', onclick: () => (close(), hooks.trade!()) }, 'Scambia') : null, sortBtn, h('button', { class: 'btn tiny ghost', type: 'button', onclick: close, 'aria-label': 'Chiudi' }, '✕')),
      guide.el,
      needsWrap,
      bagBody,
      eqBody,
      note,
    ),
  );
  parent.append(box);
  render(true);
}

export interface LootHooks {
  name: string;
  loot: Loot;
  inv: () => Stack[];
  potions: () => number;
  maxPotions: number;
  /** prende n oggetti (o 'pozione' / 'monete'); restituisce quanti ne ha presi */
  take: (id: string, n: number) => number;
  onClose: () => void;
}

/** Il baule aperto: a sinistra cosa c'è dentro, a destra la bisaccia. Quello che non entra resta nel baule. */
export function lootDialog(parent: HTMLElement, hooks: LootHooks) {
  const loot = hooks.loot;
  const close = () => {
    box.remove();
    window.removeEventListener('keydown', onKey, true);
    hooks.onClose();
  };
  const takeAll = () => {
    let got = 0;
    if (loot.coins) got += hooks.take('monete', loot.coins) ? 1 : 0;
    loot.coins = 0;
    if (loot.potions) loot.potions -= hooks.take('pozione', loot.potions);
    for (const s of loot.items) s.n -= hooks.take(s.id, s.n);
    loot.items = loot.items.filter((s) => s.n > 0);
    const left = loot.potions + loot.items.length;
    sel = null;
    play(got || !left ? 'moneta' : 'tap');
    if (!left) close();
    else {
      render();
      flash('La bisaccia è piena: il resto rimane nel baule');
    }
  };
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      close();
    } else if (e.key === 'Enter' || e.key.toLowerCase() === 'f' || e.key === ' ') {
      e.preventDefault();
      e.stopPropagation();
      takeAll();
    }
  };
  window.addEventListener('keydown', onKey, true);
  const chest = h('div', { class: 'inv-grid loot' });
  const bag = h('div', { class: 'inv-grid mini' });
  const side = h('div', { class: 'inv-left loot-side' });
  const note = h('div', { class: 'inv-note' });
  let noteT = 0;
  const flash = (t: string) => {
    note.textContent = t;
    note.classList.add('show');
    clearTimeout(noteT);
    noteT = window.setTimeout(() => note.classList.remove('show'), 1800);
  };
  // un tocco: scheda dell'oggetto (descrizione, effetti); un secondo tocco sullo stesso: nella bisaccia
  let sel: string | null = null;
  const takeOne = (id: string) => {
    if (id === 'monete') {
      hooks.take('monete', loot.coins);
      loot.coins = 0;
      play('moneta');
    } else {
      const have = id === 'pozione' ? loot.potions : (loot.items.find((x) => x.id === id)?.n ?? 0);
      const took = hooks.take(id, have);
      if (!took) {
        flash(id === 'pozione' ? 'Hai già tutte le pozioni che puoi portare' : 'La bisaccia è piena');
        play('tap');
        return;
      }
      if (id === 'pozione') loot.potions -= took;
      else {
        const st = loot.items.find((x) => x.id === id)!;
        st.n -= took;
        loot.items = loot.items.filter((x) => x.n > 0);
      }
      play('cibo');
      flash(`${ITEM_BY_ID[id].name} ×${took} nella bisaccia`);
    }
    sel = null;
    if (!loot.coins && !loot.potions && !loot.items.length) close();
    else render();
  };
  const pick = (id: string) => {
    if (sel === id) takeOne(id);
    else {
      sel = id;
      play('tap');
      render();
    }
  };
  const lootGuide = guideLine();
  const render = (anim = false) => {
    chest.classList.toggle('still', !anim);
    bag.classList.toggle('still', !anim);
    chest.textContent = '';
    let i = 0;
    if (loot.coins)
      chest.append(
        h(
          'button',
          {
            class: `inv-slot coins${sel === 'monete' ? ' on' : ''}`,
            type: 'button',
            style: `animation-delay:${anim ? i++ * 70 : 0}ms`,
            onclick: () => pick('monete'),
          },
          coinIcon(),
          h('b', null, String(loot.coins)),
        ),
      );
    const one = (id: string, n: number) => chest.append(slotEl(id, n, sel === id, () => pick(id), anim ? i++ * 70 : 0));
    if (loot.potions) one('pozione', loot.potions);
    for (const s of loot.items) one(s.id, s.n);
    if (!chest.childElementCount) chest.append(h('p', { class: 'journal-empty' }, 'Il baule è vuoto.'));
    const empty = !loot.coins && !loot.potions && !loot.items.length;
    if (empty) lootGuide.set('Hai preso tutto: puoi chiudere');
    else if (sel) lootGuide.set('Premi «Prendi» o tocca di nuovo l’oggetto per metterlo nella bisaccia', 2);
    else if (hooks.inv().length >= INV_SLOTS) lootGuide.set('Bisaccia piena: le monete entrano sempre, per il resto lascia qualcosa o portalo al forziere di casa');
    else lootGuide.set('Tocca un oggetto per vederlo · «Prendi tutto» per svuotare il baule', 1);
    // a destra: la scheda dell'oggetto scelto, altrimenti la bisaccia
    side.textContent = '';
    if (sel) {
      const take = h('div', { class: 'inv-actions' }, h('button', { class: 'btn primary', type: 'button', onclick: () => takeOne(sel!) }, 'Prendi'), h('small', { class: 'inv-hint' }, 'oppure tocca di nuovo l’oggetto'));
      if (sel === 'monete')
        side.append(
          h('div', { class: 'inv-detail', style: '--rc:#ffd23f' }, h('div', { class: 'inv-detail-head' }, coinIcon(), h('div', null, h('b', null, `${loot.coins} monete`), h('small', null, 'Monete d’oro'))), h('p', { class: 'inv-desc' }, 'Si spendono nelle botteghe del villaggio e dai mercanti.'), take),
        );
      else {
        const n = sel === 'pozione' ? loot.potions : (loot.items.find((x) => x.id === sel)?.n ?? 0);
        side.append(detailEl(sel, n, take));
      }
    } else {
      bag.textContent = '';
      if (hooks.potions()) bag.append(slotEl('pozione', hooks.potions(), false, () => {}));
      for (const s of hooks.inv()) bag.append(slotEl(s.id, s.n, false, () => {}));
      for (let k = hooks.inv().length; k < INV_SLOTS; k++) bag.append(h('span', { class: 'inv-slot void' }));
      side.append(h('h3', null, 'Bisaccia'), bag);
    }
  };
  const box = h(
    'div',
    { class: 'modal-back' },
    h(
      'div',
      { class: 'modal inventory loot-box', role: 'dialog', 'aria-label': hooks.name },
      h('div', { class: 'inv-head' }, h('h2', null, hooks.name), h('button', { class: 'btn tiny ghost', type: 'button', onclick: close, 'aria-label': 'Chiudi' }, '✕')),
      lootGuide.el,
      h('div', { class: 'inv-body' }, h('div', { class: 'inv-left' }, h('h3', null, 'Nel baule'), chest), side),
      h('div', { class: 'loot-actions' }, h('button', { class: 'btn primary wide', type: 'button', onclick: takeAll }, 'Prendi tutto')),
      note,
    ),
  );
  parent.append(box);
  render(true);
}

export interface StashHooks {
  stash: () => Stack[];
  inv: () => Stack[];
  /** sposta un'intera pila dalla bisaccia al forziere; restituisce quanti ne ha messi */
  deposit: (id: string) => number;
  /** riprende quanti ne entrano nella bisaccia */
  take: (id: string) => number;
  onClose: () => void;
}

/**
 * Il forziere di casa, senza fondo: a sinistra quello che c'è dentro, a destra la bisaccia.
 * Un tocco mostra l'oggetto, il secondo tocco lo sposta dall'altra parte; "Deposita tutto" svuota la bisaccia.
 */
export function stashDialog(parent: HTMLElement, hooks: StashHooks) {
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
  const chest = h('div', { class: 'inv-grid loot' });
  const bag = h('div', { class: 'inv-grid mini' });
  const pickLine = h('div', { class: 'stash-pick' });
  const count = h('span', { class: 'inv-count' });
  // i messaggi compaiono nella riga fissa in basso (niente scritte sopra altre scritte)
  let msg = '';
  let noteT = 0;
  const flash = (t: string) => {
    msg = t;
    clearTimeout(noteT);
    noteT = window.setTimeout(() => {
      msg = '';
      if (!sel) render();
    }, 1800);
  };
  let sel: { id: string; from: 'forziere' | 'bisaccia' } | null = null;
  const move = (id: string, from: 'forziere' | 'bisaccia') => {
    const n = from === 'bisaccia' ? hooks.deposit(id) : hooks.take(id);
    if (!n) {
      flash(from === 'forziere' ? 'La bisaccia è piena' : 'Non si può depositare');
      play('tap');
      sel = null;
      render();
      return;
    }
    play(from === 'bisaccia' ? 'forziere' : 'cibo');
    flash(`${ITEM_BY_ID[id].name} ×${n} ${from === 'bisaccia' ? 'nel forziere' : 'nella bisaccia'}`);
    sel = null;
    render();
  };
  const pick = (id: string, from: 'forziere' | 'bisaccia') => {
    if (sel && sel.id === id && sel.from === from) move(id, from);
    else {
      sel = { id, from };
      play('tap');
      render();
    }
  };
  const depositAll = () => {
    const ids = [...new Set(hooks.inv().map((s) => s.id))];
    let moved = 0;
    for (const id of ids) moved += hooks.deposit(id);
    sel = null;
    if (moved) {
      play('forziere');
      flash(`${moved} oggetti nel forziere`);
    } else flash('La bisaccia è già vuota');
    render();
  };
  const stashGuide = guideLine();
  const render = (anim = false) => {
    chest.classList.toggle('still', !anim);
    bag.classList.toggle('still', !anim);
    const stash = hooks.stash();
    chest.textContent = '';
    stash.forEach((s, i) => chest.append(slotEl(s.id, s.n, sel?.from === 'forziere' && sel.id === s.id, () => pick(s.id, 'forziere'), anim ? i * 50 : 0)));
    if (!stash.length) chest.append(h('p', { class: 'journal-empty' }, 'Il forziere è vuoto. Tocca un oggetto della bisaccia per metterlo qui.'));
    bag.textContent = '';
    for (const s of hooks.inv()) bag.append(slotEl(s.id, s.n, sel?.from === 'bisaccia' && sel.id === s.id, () => pick(s.id, 'bisaccia')));
    for (let k = hooks.inv().length; k < INV_SLOTS; k++) bag.append(h('span', { class: 'inv-slot void' }));
    const total = stash.reduce((a, s) => a + s.n, 0);
    count.textContent = `${total} oggetti custoditi · un tocco per vederlo, due per spostarlo`;
    pickLine.textContent = '';
    if (sel) stashGuide.set(sel.from === 'forziere' ? 'Premi «Prendi» o tocca di nuovo l’oggetto per riportarlo nella bisaccia' : 'Premi «Deposita» o tocca di nuovo l’oggetto per metterlo al sicuro nel forziere', 2);
    else if (!stash.length && !hooks.inv().length) stashGuide.set('Forziere e bisaccia sono vuoti: qui puoi lasciare tutto quello che trovi, senza limiti');
    else stashGuide.set('Tocca un oggetto a sinistra per riprenderlo, a destra per depositarlo · «Deposita tutto» svuota la bisaccia', 1);
    if (sel) {
      const it = ITEM_BY_ID[sel.id];
      const n = (sel.from === 'forziere' ? stash : hooks.inv()).filter((x) => x.id === sel!.id).reduce((a, x) => a + x.n, 0);
      const s = sel;
      pickLine.append(
        h('img', { src: itemIcon(s.id), alt: '' }),
        h('div', null, h('b', { style: `color:${RARITY_ITEM_COLOR[it.rarity]}` }, `${it.name} ×${n}`), h('small', null, `${KIND_LABEL[it.kind]} · ${effectLines(it).join(' · ') || it.desc}`)),
        h('button', { class: 'btn primary', type: 'button', onclick: () => move(s.id, s.from) }, s.from === 'forziere' ? 'Prendi' : 'Deposita'),
      );
      pickLine.classList.add('show');
    } else {
      pickLine.classList.toggle('show', !!msg);
      pickLine.append(msg ? h('b', { class: 'stash-msg' }, msg) : h('small', null, 'Tocca un oggetto per vederlo: nel forziere non c’è limite di spazio.'));
    }
  };
  const box = h(
    'div',
    { class: 'modal-back' },
    h(
      'div',
      { class: 'modal inventory loot-box stash-box', role: 'dialog', 'aria-label': 'Forziere senza fondo' },
      h('div', { class: 'inv-head' }, h('h2', null, 'Forziere senza fondo'), count, h('button', { class: 'btn tiny ghost', type: 'button', onclick: close, 'aria-label': 'Chiudi' }, '✕')),
      stashGuide.el,
      h('div', { class: 'inv-body' }, h('div', { class: 'inv-left' }, h('h3', null, 'Nel forziere'), chest), h('div', { class: 'inv-left loot-side' }, h('h3', null, 'Bisaccia'), bag)),
      pickLine,
      h('div', { class: 'loot-actions' }, h('button', { class: 'btn primary wide', type: 'button', onclick: depositAll }, 'Deposita tutto')),
    ),
  );
  parent.append(box);
  render(true);
}
