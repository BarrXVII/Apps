// Schermate fuori dal dungeon: campo base, buste, collezione, scheda eroe e squadra.
import { CATEGORIES, CATEGORY_BY_ID, categoryOf, HEROES, type Category, RARITIES, RARITY_LABEL, RARITY_COLOR, COPIES_FOR_LEVEL, MAX_LEVEL, effectiveStats, equippedPair, skillOptions, skinOf, type HeroDef } from '../game/heroes';
import { grimoireDialog } from './rpg';
import { armoryDialog } from './armory';
import { ARMI } from '../game/weapons';
import { PACKS, rarityOdds, type PackId, PITY_LEGENDARY } from '../game/packs';
import type { Profile } from '../game/save';
import { portrait } from '../render/portraits';
import { catalogDialog } from './catalog';
import { isNewSkin, newSkinCount, seenSkins } from '../game/skins';
import { heroCard } from './cards';
import { clear, coinIcon, fmt, h, levelTag } from './dom';
import type { OwnedHero } from '../game/save';

function progressOf(o: OwnedHero) {
  return o.level >= MAX_LEVEL ? 1 : o.copies / COPIES_FOR_LEVEL[o.level];
}
import { play } from '../audio';
// --- talenti e compagni ---
import { freeTalentPoints, talentScreen } from './talents';
import { applyTalentStats, talentFx } from '../game/talents';

export interface MenuApp {
  profile: Profile;
  save(): void;
  show(screen: 'hub' | 'buste' | 'collezione' | 'squadra'): void;
  explore(): void;
  /** gioco in due */
  coop(): void;
  amici(): void;
  /** amico già collegato, in attesa di partire insieme */
  lobby(): { ospite: boolean; nome: string } | null;
  esciLobby(): void;
  /** richieste di amicizia da guardare */
  richieste(): number;
  openPack(id: PackId, paid: boolean): void;
  refreshHub(): void;
  toast(text: string): void;
  options(): void;
  saves(): void;
}

function topBar(app: MenuApp, title: string, back = true) {
  return h(
    'header',
    { class: 'topbar' },
    back ? h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Indietro', onclick: () => (play('tap'), app.show('hub')) }, '‹') : h('span', { class: 'logo' }, 'Cripta'),
    back ? h('h1', null, title) : null,
    h('div', { class: 'wallet', 'aria-label': `${fmt(app.profile.coins)} monete` }, coinIcon(), h('b', null, fmt(app.profile.coins))),
  );
}

// ───────────────────────── campo base ─────────────────────────

export function hubScreen(root: HTMLElement, app: MenuApp) {
  const p = app.profile;
  clear(root);
  const free = p.freePacks.length;
  const owned = Object.keys(p.heroes).length;
  const firstTime = owned === 0;

  const play1 = () => {
    play('tap');
    if (p.team.length === 0) {
      app.show('buste');
      return;
    }
    app.explore();
  };

  const tile = (icon: string, label: string, sub: string | null, run: () => void, opts: { disabled?: boolean; badge?: number } = {}) =>
    h(
      'button',
      { class: 'hub-tile', type: 'button', disabled: !!opts.disabled, onclick: () => (play('tap'), run()) },
      h('span', { class: 'hub-ico', 'aria-hidden': 'true' }, icon),
      h('span', { class: 'hub-lbl' }, label),
      sub ? h('small', null, sub) : null,
      opts.badge ? h('span', { class: 'badge' }, String(opts.badge)) : null,
    );
  const none = owned === 0;
  const lobby = app.lobby();
  const attesa = !!lobby?.ospite;
  root.append(
    h(
      'div',
      { class: 'screen hub hub2' },
      h(
        'header',
        { class: 'topbar hub-top' },
        h('div', { class: 'hub-brand' }, h('span', { class: 'logo' }, 'Cripta'), h('small', { class: 'hub-sub' }, firstTime ? 'Le Terre di Pietranera ti aspettano' : `Fama ${p.fame}${p.points > 0 ? ` · ${p.points} punti abilità` : ''}`)),
        h(
          'div',
          { class: 'hub-actions' },
          h('div', { class: 'wallet', 'aria-label': `${fmt(p.coins)} monete` }, coinIcon(), h('b', null, fmt(p.coins))),
          h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Salvataggi', title: 'Salvataggi', onclick: () => (play('tap'), app.saves()) }, '💾'),
          h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Opzioni', title: 'Opzioni', onclick: () => (play('tap'), app.options()) }, '⚙'),
        ),
      ),
      firstTime ? h('p', { class: 'hub-hint' }, 'Apri la busta di benvenuto per trovare la tua prima squadra.') : null,
      h(
        'div',
        { class: 'hub-bottom' },
        h(
          'div',
          { class: 'hub-main' },
          h(
            'button',
            { class: `btn primary big hub-play${attesa ? ' attesa' : ''}`, type: 'button', disabled: attesa, onclick: firstTime ? () => (play('tap'), app.openPack('benvenuto', false)) : play1 },
            h('span', { class: 'hub-play-t' }, firstTime ? 'Apri la busta' : attesa ? `Aspetta ${lobby!.nome}` : lobby ? 'Partite insieme' : p.pos ? 'Continua' : 'Inizia l’avventura'),
            h('small', null, firstTime ? 'di benvenuto' : attesa ? 'entrate insieme' : lobby ? `tu e ${lobby.nome}, nel tuo mondo` : 'Terre di Pietranera'),
          ),
          h(
            'div',
            { class: 'hub-due' },
            lobby
              ? h('button', { class: 'btn', type: 'button', onclick: () => (play('tap'), app.esciLobby()) }, 'Lascia')
              : h('button', { class: 'btn', type: 'button', disabled: none, onclick: () => (play('tap'), app.coop()) }, 'Gioca in 2'),
            h('button', { class: 'btn', type: 'button', disabled: none, onclick: () => (play('tap'), app.amici()) }, '👥 Amici', app.richieste() ? h('span', { class: 'badge' }, String(app.richieste())) : null),
          ),
        ),
        h(
          'nav',
          { class: 'hub-grid' },
          tile('🎴', 'Buste', null, () => app.show('buste'), { badge: free }),
          tile('📖', 'Collezione', `${owned}/${HEROES.length}`, () => app.show('collezione'), { badge: newSkinCount(p) }),
          tile('🛡', 'Squadra', null, () => app.show('squadra'), { disabled: none }),
          tile('✦', 'Grimorio', null, () => grimoireDialog(root, p, { save: app.save, toast: app.toast, onChange: () => hubScreen(root, app) }), { disabled: none, badge: p.points }),
          tile('⚔', 'Armeria', `${p.armi.length}/${ARMI.length}`, () => armoryDialog(root, p, { save: app.save, onChange: () => app.refreshHub() }), { disabled: none }),
          tile('💾', 'Salvataggi', null, () => app.saves()),
        ),
      ),
    ),
  );
}

export function choiceDialog(root: HTMLElement, title: string, options: { label: string; sub?: string; run: () => void; primary?: boolean }[]) {
  const close = () => box.remove();
  const box = h(
    'div',
    { class: 'modal-back', onclick: (e: Event) => e.target === box && close() },
    h(
      'div',
      { class: 'modal small', role: 'dialog', 'aria-label': title },
      h('h2', null, title),
      ...options.map((o) =>
        h('button', { class: `btn ${o.primary ? 'primary' : ''} wide`, type: 'button', onclick: () => (close(), o.run()) }, o.label, o.sub ? h('small', null, o.sub) : null),
      ),
      h('button', { class: 'btn ghost wide', type: 'button', onclick: close }, 'Annulla'),
    ),
  );
  root.append(box);
}

// ───────────────────────── buste ─────────────────────────

function packArt(id: PackId) {
  const p = PACKS[id];
  return h(
    'div',
    { class: `pack-art pack-${id}`, style: { '--pc': p.color, '--pa': p.accent } },
    h('span', { class: 'pack-crimp top' }),
    h('span', { class: 'pack-emblem' }, h('span', null, '✦')),
    h('span', { class: 'pack-label' }, p.name.replace('Busta ', '').replace("d'", '')),
    h('span', { class: 'pack-crimp bottom' }),
  );
}

export function packsScreen(root: HTMLElement, app: MenuApp) {
  const p = app.profile;
  clear(root);
  const freeCounts = new Map<PackId, number>();
  for (const f of p.freePacks) freeCounts.set(f, (freeCounts.get(f) ?? 0) + 1);

  const shop = (['bronzo', 'argento', 'oro'] as PackId[]).map((id) => {
    const pk = PACKS[id];
    const odds = rarityOdds(pk);
    const can = p.coins >= pk.price;
    return h(
      'div',
      { class: 'pack-tile' },
      packArt(id),
      h('h3', null, pk.name),
      h('p', { class: 'pack-desc' }, pk.desc),
      h(
        'p',
        { class: 'odds' },
        RARITIES.filter((r) => odds[r] > 0).map((r) => h('span', { style: { color: RARITY_COLOR[r] } }, `${RARITY_LABEL[r]} ${(odds[r] * 100).toFixed(odds[r] < 0.01 ? 1 : 0)}%`)),
      ),
      h(
        'button',
        {
          class: `btn ${can ? 'primary' : ''}`,
          type: 'button',
          disabled: !can,
          onclick: () => {
            if (p.team.length === 0) return app.toast('Apri prima la busta di benvenuto');
            app.openPack(id, true);
          },
        },
        coinIcon(),
        fmt(pk.price),
      ),
    );
  });

  root.append(
    h(
      'div',
      { class: 'screen packs' },
      topBar(app, 'Buste'),
      h(
        'div',
        { class: 'scroll' },
        freeCounts.size
          ? h(
              'section',
              { class: 'free-packs' },
              h('h2', null, 'Da aprire'),
              h(
                'div',
                { class: 'free-row' },
                [...freeCounts].map(([id, n]) =>
                  h('button', { class: 'free-pack', type: 'button', onclick: () => app.openPack(id, false) }, packArt(id), h('span', null, n > 1 ? `${PACKS[id].name} ×${n}` : PACKS[id].name), h('b', null, 'Apri')),
                ),
              ),
            )
          : null,
        h('section', { class: 'shop' }, h('h2', null, 'Negozio'), h('div', { class: 'shop-row' }, shop)),
        h(
          'p',
          { class: 'fine-print' },
          `Ogni busta di Bronzo è gratis una volta al giorno. Dopo ${PITY_LEGENDARY} buste senza una Leggendaria, la successiva ne contiene una sicura (mancano ${Math.max(0, PITY_LEGENDARY - p.pity)} buste). Più carte uguali trovi, più l’eroe sale di livello (fino al ${MAX_LEVEL}): ogni livello dà +10% di vita e attacco. Al livello massimo le carte uguali diventano monete. A volte trovi una skin per un eroe che hai già.`,
        ),
      ),
    ),
  );
}

// ───────────────────────── collezione ─────────────────────────

/** Come si ordina la collezione: per rarità o per categoria (resta scelto finché il gioco è aperto). */
let collSort: 'rarita' | 'categoria' = 'rarita';

export function collectionScreen(root: HTMLElement, app: MenuApp, filter: string = 'tutti') {
  const p = app.profile;
  clear(root);
  const byCat = collSort === 'categoria';
  const keys: string[] = byCat ? CATEGORIES.map((c) => c.id) : [...RARITIES];
  if (filter !== 'tutti' && !keys.includes(filter)) filter = 'tutti';
  const groupOf = (d: HeroDef): string => (byCat ? categoryOf(d) : d.rarity);
  const heroes = HEROES.filter((d) => filter === 'tutti' || groupOf(d) === filter)
    .map((d, i) => ({ d, i }))
    .sort((a, b) => keys.indexOf(groupOf(a.d)) - keys.indexOf(groupOf(b.d)) || (byCat ? RARITIES.indexOf(a.d.rarity) - RARITIES.indexOf(b.d.rarity) : 0) || a.i - b.i)
    .map((x) => x.d);
  const owned = Object.keys(p.heroes).length;
  const labelOf = (k: string) => (byCat ? CATEGORY_BY_ID[k as Category].name : RARITY_LABEL[k as keyof typeof RARITY_LABEL]);
  const colorOf = (k: string) => (byCat ? CATEGORY_BY_ID[k as Category].color : RARITY_COLOR[k as keyof typeof RARITY_COLOR]);
  // con "Tutti" la griglia è divisa in gruppi, ognuno col suo titolo
  const gridItems: HTMLElement[] = [];
  let last = '';
  for (const d of heroes) {
    const g = groupOf(d);
    if (filter === 'tutti' && g !== last) {
      last = g;
      const n = HEROES.filter((x) => groupOf(x) === g);
      gridItems.push(
        h(
          'p',
          { class: 'coll-group', style: { '--chip': colorOf(g) } },
          byCat ? h('span', { class: 'coll-gico' }, CATEGORY_BY_ID[g as Category].icon) : null,
          labelOf(g),
          h('small', null, `${n.filter((x) => p.heroes[x.id]).length}/${n.length}`),
        ),
      );
    }
    const o = p.heroes[d.id];
    gridItems.push(
      heroCard(d.id, {
        owned: !!o,
        skin: o?.skin,
        level: o?.level,
        progress: o ? progressOf(o) : null,
        badge: o && newSkinCount(p, d.id) ? 'Skin nuova!' : o && p.team.includes(d.id) ? 'In squadra' : undefined,
        onClick: o ? () => (play('tap'), heroDetail(root, app, d, () => collectionScreen(root, app, filter))) : () => app.toast('Trovalo in una busta!'),
      }),
    );
  }
  root.append(
    h(
      'div',
      { class: 'screen collection' },
      topBar(app, `Collezione ${owned}/${HEROES.length}`),
      h(
        'div',
        { class: 'filters', role: 'tablist' },
        // ordina per rarità o per categoria: i filtri accanto cambiano di conseguenza
        h(
          'button',
          {
            class: 'chip sort-chip',
            type: 'button',
            title: 'Cambia ordine',
            onclick: () => {
              play('tap');
              collSort = byCat ? 'rarita' : 'categoria';
              collectionScreen(root, app, 'tutti');
            },
          },
          h('small', null, 'Ordina per'),
          byCat ? 'Categoria' : 'Rarità',
        ),
        ['tutti', ...keys].map((r) =>
          h(
            'button',
            {
              class: `chip${filter === r ? ' on' : ''}`,
              type: 'button',
              role: 'tab',
              'aria-selected': filter === r ? 'true' : 'false',
              style: r !== 'tutti' ? { '--chip': colorOf(r) } : undefined,
              onclick: () => collectionScreen(root, app, r),
            },
            r === 'tutti' ? 'Tutti' : byCat ? `${CATEGORY_BY_ID[r as Category].icon} ${labelOf(r)}` : labelOf(r),
          ),
        ),
        // tutte le skin, eroe per eroe: si indossano da qui
        h(
          'button',
          {
            class: `chip skins-chip${newSkinCount(p) ? ' hot' : ''}`,
            type: 'button',
            onclick: () => {
              play('tap');
              catalogDialog(root, p, {
                wear: (hid, sk) => {
                  p.heroes[hid].skin = sk;
                  app.save();
                  app.refreshHub();
                },
                onClose: () => {
                  app.save();
                  collectionScreen(root, app, filter);
                },
              });
            },
          },
          'Skin ',
          newSkinCount(p) ? h('em', { class: 'skin-new' }, `${newSkinCount(p)} nuove`) : null,
        ),
      ),
      h('div', { class: 'scroll' }, h('div', { class: 'card-grid' }, gridItems)),
    ),
  );
}

const STAT_MAX = { hp: 1100, atk: 70, def: 50, spd: 5.5, rate: 2, range: 7 };

export function heroDetail(root: HTMLElement, app: MenuApp, def: HeroDef, onClose: () => void) {
  const p = app.profile;
  const o = p.heroes[def.id];
  if (!o) return;
  const tfx = talentFx(def.id, o.talents);
  const st = applyTalentStats(effectiveStats(def, o.level, p.fame), tfx);
  const nx = o.level < MAX_LEVEL ? applyTalentStats(effectiveStats(def, o.level + 1, p.fame), tfx) : null;
  const close = () => {
    box.remove();
    onClose();
  };
  const bar = (label: string, value: number, max: number, text: string, gain = '') =>
    h(
      'div',
      { class: 'stat' },
      h('span', null, label),
      h('span', { class: 'stat-bar' }, h('i', { style: { width: `${Math.min(100, (value / max) * 100)}%` } })),
      h('b', null, text, gain ? h('small', { class: 'gain' }, ` +${gain}`) : null),
    );
  const need = o.level < MAX_LEVEL ? COPIES_FOR_LEVEL[o.level] : 0;
  const inTeam = p.team.includes(def.id);
  const skin = skinOf(def, o.skin);

  const box = h(
    'div',
    { class: 'modal-back' },
    h(
      'div',
      { class: `modal hero-detail r-${def.rarity}`, role: 'dialog', 'aria-label': `${def.name} ${def.title}` },
      h('button', { class: 'icon-btn close', type: 'button', 'aria-label': 'Chiudi', onclick: close }, '×'),
      h(
        'div',
        { class: 'detail-head' },
        h('div', { class: 'detail-art', style: skin.glow ? { '--glow': skin.glow } : undefined }, h('img', { src: portrait(def.id, o.skin), alt: '' })),
        h(
          'div',
          { class: 'detail-id' },
          h('span', { class: 'rarity-tag', style: { background: RARITY_COLOR[def.rarity] } }, RARITY_LABEL[def.rarity]),
          h('h2', null, def.name, h('small', null, ' ' + def.title)),
          h('p', { class: 'role' }, h('b', { style: { color: CATEGORY_BY_ID[categoryOf(def)].color } }, `${CATEGORY_BY_ID[categoryOf(def)].icon} ${CATEGORY_BY_ID[categoryOf(def)].name}`), ' · ', def.role, ' · ', def.attack === 'mischia' ? 'corpo a corpo' : 'a distanza', def.area ? ' · colpi ad area' : ''),
          levelTag(o.level, progressOf(o), MAX_LEVEL),
          o.level < MAX_LEVEL
            ? h('p', { class: 'copies' }, `Carte uguali: ${o.copies}/${need} per il livello ${o.level + 1}`)
            : h('p', { class: 'copies' }, 'Livello massimo: le carte uguali diventano monete'),
          (() => {
            const free = freeTalentPoints(p, def.id);
            return h(
              'button',
              {
                class: `btn tal-open${free ? ' primary' : ''}`,
                type: 'button',
                onclick: () => {
                  play('tap');
                  talentScreen(root, p, def, {
                    save: () => app.save(),
                    toast: (t) => app.toast(t),
                    onClose: () => {
                      box.remove();
                      heroDetail(root, app, def, onClose);
                    },
                  });
                },
              },
              '✦ Talenti',
              free ? h('span', { class: 'tal-dot' }, String(free)) : null,
            );
          })(),
          h('p', { class: 'lore' }, def.lore),
        ),
      ),
      h(
        'div',
        { class: 'stats' },
        bar('Vita', st.hp, STAT_MAX.hp, fmt(st.hp), nx ? fmt(nx.hp - st.hp) : ''),
        bar('Attacco', st.atk, STAT_MAX.atk, fmt(st.atk), nx ? fmt(nx.atk - st.atk) : ''),
        bar('Difesa', st.def, STAT_MAX.def, fmt(st.def), nx && nx.def > st.def ? fmt(nx.def - st.def) : ''),
        bar('Velocità', st.spd, STAT_MAX.spd, st.spd.toFixed(1)),
        bar('Cadenza', st.rate, STAT_MAX.rate, `${st.rate.toFixed(1)}/s`),
        bar('Portata', st.range, STAT_MAX.range, st.range < 2 ? 'mischia' : `${st.range}`),
        bar('Critico', st.crit, 0.3, `${(st.crit * 100).toFixed(1).replace('.0', '')}%`),
        nx ? h('p', { class: 'gain-note' }, `+ = quanto guadagni al livello ${o.level + 1}`) : null,
      ),
      h(
        'div',
        { class: 'abilities' },
        h('p', { class: 'tech-hint' }, 'Abilità: assegnane due ai tasti. Altre si sbloccano salendo di livello o imparandole dal Grimorio.'),
        (() => {
          const [a1, a2] = equippedPair(def, o.level, o.skill, o.skill2, p.grimoire);
          const assign = (id: string, slot: 1 | 2) => {
            play('tap');
            const other = slot === 1 ? a2?.id : a1.id;
            if (slot === 1) {
              o.skill = id;
              if (other === id) o.skill2 = a1.id;
            } else {
              o.skill2 = id;
              if (other === id) o.skill = a2?.id;
            }
            app.save();
            box.remove();
            heroDetail(root, app, def, onClose);
          };
          return skillOptions(def, p.grimoire).map(({ ability: a, level, grimoire }) => {
            const open = o.level >= level;
            const on1 = a1.id === a.id;
            const on2 = a2?.id === a.id;
            return h(
              'div',
              { class: `ability tech${on1 || on2 ? ' on' : ''}${open ? '' : ' locked'}` },
              h('span', { class: 'ab-kind skill' }, on1 ? 'Tasto 1' : on2 ? 'Tasto 2' : open ? (grimoire ? 'Grimorio' : 'Abilità') : `🔒 Liv. ${level}`),
              h('b', null, a.name),
              h('small', null, `ricarica ${a.cost} s`),
              h('p', null, a.desc),
              open
                ? h(
                    'div',
                    { class: 'ab-assign' },
                    h('button', { class: `btn tiny${on1 ? ' primary' : ''}`, type: 'button', 'aria-pressed': on1 ? 'true' : 'false', onclick: () => assign(a.id, 1) }, 'Tasto 1'),
                    h('button', { class: `btn tiny${on2 ? ' primary' : ''}`, type: 'button', 'aria-pressed': on2 ? 'true' : 'false', onclick: () => assign(a.id, 2) }, 'Tasto 2'),
                  )
                : null,
            );
          });
        })(),
        h('div', { class: 'ability' }, h('span', { class: 'ab-kind ult' }, 'Suprema'), h('b', null, def.ultimate.name), h('small', null, 'si carica combattendo'), h('p', null, def.ultimate.desc)),
        h('div', { class: 'ability' }, h('span', { class: 'ab-kind passive' }, 'Passiva'), h('b', null, def.passive.name), h('p', null, def.passive.desc)),
      ),
      h('h3', { class: 'skins-title' }, 'Skin', newSkinCount(p, def.id) ? h('em', { class: 'skin-new' }, 'Nuova!') : null),
      h(
        'div',
        { class: 'skins' },
        def.skins.map((s) => {
          const has = o.skins.includes(s.id);
          const on = o.skin === s.id;
          return h(
            'button',
            {
              class: `skin r-${s.rarity}${on ? ' on' : ''}${has ? '' : ' locked'}`,
              type: 'button',
              'aria-pressed': on ? 'true' : 'false',
              onclick: () => {
                if (!has) return app.toast('Skin da trovare nelle buste');
                play('tap');
                o.skin = s.id;
                app.save();
                box.remove();
                heroDetail(root, app, def, onClose);
                app.refreshHub();
              },
            },
            h('img', { src: portrait(def.id, s.id), alt: '' }),
            h('span', null, s.name),
            isNewSkin(p, def.id, s.id) ? h('em', { class: 'skin-new' }, 'Nuova!') : null,
            h('small', { style: { color: RARITY_COLOR[s.rarity] } }, has ? RARITY_LABEL[s.rarity] : '🔒 ' + RARITY_LABEL[s.rarity]),
          );
        }),
      ),
      h(
        'button',
        {
          class: `btn ${inTeam ? '' : 'primary'} wide`,
          type: 'button',
          onclick: () => {
            if (inTeam) {
              if (p.team.length <= 1) return app.toast('Serve almeno un eroe in squadra');
              p.team = p.team.filter((id) => id !== def.id);
            } else {
              if (p.team.length >= 3) p.team[2] = def.id;
              else p.team.push(def.id);
            }
            app.save();
            app.refreshHub();
            box.remove();
            heroDetail(root, app, def, onClose);
          },
        },
        inTeam ? 'Togli dalla squadra' : p.team.length >= 3 ? 'Metti in squadra (al posto del terzo)' : 'Metti in squadra',
      ),
    ),
  );
  // la testata resta ferma: scorrono solo statistiche, abilità e skin
  const dlg = box.firstElementChild as HTMLElement;
  const body = h('div', { class: 'detail-body' });
  for (const el of [...dlg.children]) if (!el.classList.contains('close') && !el.classList.contains('detail-head')) body.append(el);
  dlg.append(body);
  root.append(box);
  // una skin nuova: la scheda scorre da sola fino ai vestiti, poi non è più "nuova"
  if (newSkinCount(p, def.id)) {
    requestAnimationFrame(() => body.querySelector('.skins-title')?.scrollIntoView({ block: 'start', behavior: 'smooth' }));
    seenSkins(p, def.id);
    app.save();
  }
}

// ───────────────────────── squadra ─────────────────────────

export function teamScreen(root: HTMLElement, app: MenuApp, selected = 0, filter: string = 'tutti') {
  const p = app.profile;
  clear(root);
  const again = (sel = selected, f = filter) => teamScreen(root, app, sel, f);
  const pick = (d: HeroDef) => {
    play('tap');
    const cur = p.team.indexOf(d.id);
    if (cur >= 0 && p.team[selected]) {
      [p.team[cur], p.team[selected]] = [p.team[selected], p.team[cur]];
    } else if (cur < 0) {
      if (selected < p.team.length) p.team[selected] = d.id;
      else p.team.push(d.id);
    }
    app.save();
    app.refreshHub();
    again(Math.min(2, selected + 1));
  };
  // a sinistra i tre posti della squadra, ognuno con quello che serve sapere a colpo d'occhio
  const slots = h(
    'div',
    { class: 'tm-slots' },
    h('b', { class: 'tm-title' }, 'La tua squadra'),
    [0, 1, 2].map((i) => {
      const id = p.team[i];
      const on = selected === i;
      if (!id)
        return h(
          'button',
          { class: `tm-slot empty${on ? ' sel' : ''}`, type: 'button', onclick: () => (play('tap'), again(i)) },
          h('span', { class: 'tm-num' }, String(i + 1)),
          h('span', { class: 'tm-empty' }, on ? 'Scegli un eroe a destra' : 'Posto libero'),
        );
      const d = HEROES.find((x) => x.id === id)!;
      const o = p.heroes[id];
      const cat = CATEGORY_BY_ID[categoryOf(d)];
      return h(
        'button',
        { class: `tm-slot r-${d.rarity}${on ? ' sel' : ''}`, type: 'button', 'aria-pressed': on ? 'true' : 'false', onclick: () => (play('tap'), again(i)) },
        h('span', { class: 'tm-num' }, String(i + 1)),
        h('span', { class: 'tm-face' }, h('img', { src: portrait(id, o.skin), alt: '', draggable: 'false' })),
        h(
          'span',
          { class: 'tm-info' },
          h('b', null, d.name),
          h('small', { style: `color:${cat.color}` }, `${cat.icon} ${cat.name}`),
          h('small', { class: 'tm-lv' }, `Liv. ${o.level} · ${RARITY_LABEL[d.rarity]}`),
        ),
        on ? h('span', { class: 'tm-swap' }, '⇄') : null,
      );
    }),
    h('p', { class: 'tm-tip' }, 'Tocca un posto, poi un eroe. In battaglia li cambi quando vuoi.'),
  );
  // a destra tutti gli eroi: quelli trovati si scelgono, gli altri si vedono in ombra (da trovare nelle buste)
  const cats = ['tutti', ...Object.keys(CATEGORY_BY_ID)];
  const shown = HEROES.filter((d) => filter === 'tutti' || categoryOf(d) === filter);
  const ownedN = HEROES.filter((d) => p.heroes[d.id]).length;
  const chips = h(
    'div',
    { class: 'tm-chips', role: 'tablist' },
    cats.map((c) => {
      const cat = c === 'tutti' ? null : CATEGORY_BY_ID[c as keyof typeof CATEGORY_BY_ID];
      return h(
        'button',
        { class: `tm-chip${filter === c ? ' on' : ''}`, type: 'button', role: 'tab', style: cat ? `--c:${cat.color}` : undefined, onclick: () => (play('tap'), again(selected, c)) },
        cat ? `${cat.icon} ${cat.name}` : `Tutti ${ownedN}/${HEROES.length}`,
      );
    }),
  );
  const grid = h(
    'div',
    { class: 'tm-grid' },
    [...shown]
      .sort((a, b) => Number(!!p.heroes[b.id]) - Number(!!p.heroes[a.id]))
      .map((d) => {
        const o = p.heroes[d.id];
        const cat = CATEGORY_BY_ID[categoryOf(d)];
        if (!o)
          return h(
            'div',
            { class: `tm-hero locked r-${d.rarity}`, title: 'Da trovare nelle buste' },
            h('span', { class: 'tm-pic' }, h('img', { src: portrait(d.id, 'base'), alt: '', draggable: 'false' })),
            h('b', null, '???'),
            h('small', { style: `color:${cat.color}` }, cat.icon),
          );
        const slot = p.team.indexOf(d.id);
        return h(
          'button',
          { class: `tm-hero r-${d.rarity}${slot >= 0 ? ' in' : ''}`, type: 'button', onclick: () => pick(d) },
          h('span', { class: 'tm-pic' }, h('img', { src: portrait(d.id, o.skin), alt: '', draggable: 'false' })),
          slot >= 0 ? h('span', { class: 'tm-badge' }, String(slot + 1)) : null,
          h('b', null, d.name),
          h('small', null, h('span', { style: `color:${cat.color}` }, cat.icon), ` Liv. ${o.level}`),
        );
      }),
  );
  root.append(
    h(
      'div',
      { class: 'screen team2' },
      topBar(app, 'Squadra'),
      h('div', { class: 'tm-body' }, slots, h('div', { class: 'tm-roster' }, chips, h('div', { class: 'tm-scroll' }, grid))),
    ),
  );
}
