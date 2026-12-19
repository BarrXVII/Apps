// Schermate fuori dal dungeon: campo base, buste, collezione, scheda eroe e squadra.
import { HEROES, RARITIES, RARITY_LABEL, RARITY_COLOR, COPIES_FOR_LEVEL, MAX_LEVEL, effectiveStats, equippedSkill, heroById, skillOptions, skinOf, type HeroDef } from '../game/heroes';
import { PACKS, rarityOdds, type PackId, PITY_LEGENDARY } from '../game/packs';
import type { Profile } from '../game/save';
import { portrait } from '../render/portraits';
import { heroCard } from './cards';
import { clear, coinIcon, fmt, h, levelTag } from './dom';
import type { OwnedHero } from '../game/save';

function progressOf(o: OwnedHero) {
  return o.level >= MAX_LEVEL ? 1 : o.copies / COPIES_FOR_LEVEL[o.level];
}
import { play } from '../audio';

export interface MenuApp {
  profile: Profile;
  save(): void;
  show(screen: 'hub' | 'buste' | 'collezione' | 'squadra'): void;
  startRun(fromFloor: number): void;
  openPack(id: PackId, paid: boolean): void;
  refreshHub(): void;
  toast(text: string): void;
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
    if (p.checkpoint > 0) {
      choiceDialog(root, 'Da dove scendi?', [
        { label: 'Piano 1', sub: 'Tutta la discesa', run: () => app.startRun(1) },
        { label: `Piano ${p.checkpoint + 1}`, sub: 'Dopo l’ultimo boss sconfitto', run: () => app.startRun(p.checkpoint + 1), primary: true },
      ]);
    } else app.startRun(1);
  };

  root.append(
    h(
      'div',
      { class: 'screen hub' },
      topBar(app, '', false),
      h(
        'div',
        { class: 'hub-info' },
        firstTime
          ? h('p', { class: 'hub-hint' }, 'Benvenuto nella Cripta! Apri la tua prima busta per trovare la squadra.')
          : h(
              'p',
              { class: 'hub-team-names' },
              p.team.map((id) => {
                const d = heroById(id);
                return h('span', { style: { color: RARITY_COLOR[d.rarity] } }, d.name);
              }),
            ),
        p.bestFloor > 0 ? h('p', { class: 'hub-record' }, `Record: piano ${p.bestFloor}`) : null,
      ),
      h(
        'nav',
        { class: 'hub-nav' },
        h(
          'button',
          { class: 'btn primary big', type: 'button', onclick: firstTime ? () => (play('tap'), app.openPack('benvenuto', false)) : play1 },
          firstTime ? 'Apri la busta di benvenuto' : 'Scendi nella Cripta',
        ),
        h(
          'div',
          { class: 'hub-row' },
          h('button', { class: 'btn', type: 'button', onclick: () => (play('tap'), app.show('buste')) }, 'Buste', free ? h('span', { class: 'badge' }, String(free)) : null),
          h('button', { class: 'btn', type: 'button', onclick: () => (play('tap'), app.show('collezione')) }, 'Collezione', h('small', null, `${owned}/${HEROES.length}`)),
          h('button', { class: 'btn', type: 'button', disabled: owned === 0, onclick: () => (play('tap'), app.show('squadra')) }, 'Squadra'),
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

export function collectionScreen(root: HTMLElement, app: MenuApp, filter: string = 'tutti') {
  const p = app.profile;
  clear(root);
  const heroes = HEROES.filter((d) => filter === 'tutti' || d.rarity === filter);
  const owned = Object.keys(p.heroes).length;
  root.append(
    h(
      'div',
      { class: 'screen collection' },
      topBar(app, `Collezione ${owned}/${HEROES.length}`),
      h(
        'div',
        { class: 'filters', role: 'tablist' },
        ['tutti', ...RARITIES].map((r) =>
          h(
            'button',
            {
              class: `chip${filter === r ? ' on' : ''}`,
              type: 'button',
              role: 'tab',
              'aria-selected': filter === r ? 'true' : 'false',
              style: r !== 'tutti' ? { '--chip': RARITY_COLOR[r as keyof typeof RARITY_COLOR] } : undefined,
              onclick: () => collectionScreen(root, app, r),
            },
            r === 'tutti' ? 'Tutti' : RARITY_LABEL[r as keyof typeof RARITY_LABEL],
          ),
        ),
      ),
      h(
        'div',
        { class: 'scroll' },
        h(
          'div',
          { class: 'card-grid' },
          heroes.map((d) => {
            const o = p.heroes[d.id];
            return heroCard(d.id, {
              owned: !!o,
              skin: o?.skin,
              level: o?.level,
              progress: o ? progressOf(o) : null,
              badge: o && p.team.includes(d.id) ? 'In squadra' : undefined,
              onClick: o ? () => (play('tap'), heroDetail(root, app, d, () => collectionScreen(root, app, filter))) : () => app.toast('Trovalo in una busta!'),
            });
          }),
        ),
      ),
    ),
  );
}

const STAT_MAX = { hp: 1100, atk: 70, def: 50, spd: 5.5, rate: 2, range: 7 };

export function heroDetail(root: HTMLElement, app: MenuApp, def: HeroDef, onClose: () => void) {
  const p = app.profile;
  const o = p.heroes[def.id];
  if (!o) return;
  const st = effectiveStats(def, o.level);
  const nx = o.level < MAX_LEVEL ? effectiveStats(def, o.level + 1) : null;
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
          h('p', { class: 'role' }, def.role, ' · ', def.attack === 'mischia' ? 'corpo a corpo' : 'a distanza'),
          levelTag(o.level, progressOf(o), MAX_LEVEL),
          o.level < MAX_LEVEL
            ? h('p', { class: 'copies' }, `Carte uguali: ${o.copies}/${need} per il livello ${o.level + 1}`)
            : h('p', { class: 'copies' }, 'Livello massimo: le carte uguali diventano monete'),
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
        h('p', { class: 'tech-hint' }, 'Abilità: scegline una. Le altre si sbloccano salendo di livello.'),
        skillOptions(def).map(({ ability: a, level }) => {
          const open = o.level >= level;
          const on = equippedSkill(def, o.level, o.skill).id === a.id;
          return h(
            'button',
            {
              class: `ability tech${on ? ' on' : ''}${open ? '' : ' locked'}`,
              type: 'button',
              'aria-pressed': on ? 'true' : 'false',
              onclick: () => {
                if (!open) return app.toast(`Si sblocca al livello ${level}`);
                play('tap');
                o.skill = a.id;
                app.save();
                box.remove();
                heroDetail(root, app, def, onClose);
              },
            },
            h('span', { class: 'ab-kind skill' }, on ? 'In uso' : open ? 'Abilità' : `🔒 Liv. ${level}`),
            h('b', null, a.name),
            h('small', null, `ricarica ${a.cost} s`),
            h('p', null, a.desc),
          );
        }),
        h('div', { class: 'ability' }, h('span', { class: 'ab-kind ult' }, 'Suprema'), h('b', null, def.ultimate.name), h('small', null, 'si carica combattendo'), h('p', null, def.ultimate.desc)),
        h('div', { class: 'ability' }, h('span', { class: 'ab-kind passive' }, 'Passiva'), h('b', null, def.passive.name), h('p', null, def.passive.desc)),
      ),
      h('h3', null, 'Skin'),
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
  root.append(box);
}

// ───────────────────────── squadra ─────────────────────────

export function teamScreen(root: HTMLElement, app: MenuApp, selected = 0) {
  const p = app.profile;
  clear(root);
  const owned = HEROES.filter((d) => p.heroes[d.id]);
  root.append(
    h(
      'div',
      { class: 'screen team' },
      topBar(app, 'Squadra'),
      h('p', { class: 'hint' }, 'Tocca un posto, poi scegli l’eroe. In combattimento ne controlli uno alla volta e puoi cambiarlo quando vuoi.'),
      h(
        'div',
        { class: 'team-slots' },
        [0, 1, 2].map((i) => {
          const id = p.team[i];
          return h(
            'div',
            { class: `team-slot${selected === i ? ' sel' : ''}` },
            id
              ? heroCard(id, { skin: p.heroes[id].skin, level: p.heroes[id].level, progress: progressOf(p.heroes[id]), small: true, selected: selected === i, onClick: () => teamScreen(root, app, i) })
              : h('button', { class: 'card small empty', type: 'button', onclick: () => teamScreen(root, app, i) }, 'Vuoto'),
          );
        }),
      ),
      h(
        'div',
        { class: 'scroll' },
        h(
          'div',
          { class: 'card-grid' },
          owned.map((d) =>
            heroCard(d.id, {
              skin: p.heroes[d.id].skin,
              level: p.heroes[d.id].level,
              progress: progressOf(p.heroes[d.id]),
              small: true,
              badge: p.team.includes(d.id) ? `Posto ${p.team.indexOf(d.id) + 1}` : undefined,
              onClick: () => {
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
                teamScreen(root, app, Math.min(2, selected + 1));
              },
            }),
          ),
        ),
      ),
    ),
  );
}
