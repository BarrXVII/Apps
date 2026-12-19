// Finestre del gioco di ruolo: dialogo con gli NPC, Grimorio delle tecniche e Diario con la mappa.
import { TECHNIQUES, equippedPair, heroById } from '../game/heroes';
import { GRIMOIRE_COST, NPCS, QUESTS, active, learn, progressLabel, xpToNext, FAME_CAP, type Choice, type QuestDef, type Talk } from '../game/quests';
import type { Profile } from '../game/save';
import { play } from '../audio';
import { coinIcon, h } from './dom';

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
    for (const [id, cost] of Object.entries(GRIMOIRE_COST)) {
      const a = TECHNIQUES[id];
      if (!a) continue;
      const known = p.grimoire.includes(id);
      const can = !known && p.points >= cost;
      list.append(
        h(
          'div',
          { class: `ability tech${known ? ' on' : ''}${can || known ? '' : ' locked'}` },
          h('span', { class: 'ab-kind skill' }, known ? 'Imparata' : `${cost} punt${cost === 1 ? 'o' : 'i'}`),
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

// ───────────────────────── Diario e mappa ─────────────────────────

export interface JournalHooks {
  /** disegna la mappa intera con i segni nel canvas dato */
  drawMap(cv: HTMLCanvasElement): void;
  track(id: string): void;
  grimoire(): void;
  armory(): void;
  onClose(): void;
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
  const cv = h('canvas', { class: 'journal-map', width: 288, height: 224, 'aria-label': 'Mappa delle Terre di Pietranera' });
  hooks.drawMap(cv);
  const list = active(p);
  const done = QUESTS.filter((q) => p.quests[q.id]?.s === 'fatta').length;
  const next = p.fame >= FAME_CAP ? 0 : xpToNext(p.fame);
  const box = h(
    'div',
    { class: 'modal-back' },
    h(
      'div',
      { class: 'modal journal', role: 'dialog', 'aria-label': 'Diario' },
      h('button', { class: 'icon-btn close', type: 'button', 'aria-label': 'Chiudi', onclick: close }, '×'),
      h(
        'div',
        { class: 'journal-cols' },
        h(
          'div',
          { class: 'journal-left' },
          h('h2', null, 'Diario'),
          h(
            'p',
            { class: 'journal-fame' },
            h('b', null, `Fama ${p.fame}`),
            next ? ` · ${p.xp}/${next} XP` : ' · massima',
            ` · ${done}/${QUESTS.length} missioni`,
          ),
          h(
            'div',
            { class: 'journal-btns' },
            h('button', { class: 'btn tiny', type: 'button', onclick: () => (close(), hooks.grimoire()) }, `Grimorio (${p.points} punti)`),
            h('button', { class: 'btn tiny', type: 'button', onclick: () => (close(), hooks.armory()) }, `Armeria (${p.armi.length})`),
          ),
          list.length
            ? h(
                'ul',
                { class: 'journal-list' },
                list.map((q) => {
                  const st = p.quests[q.id];
                  const on = p.track === q.id;
                  return h(
                    'li',
                    null,
                    h(
                      'button',
                      {
                        class: `jq${on ? ' on' : ''}${st.s === 'pronta' ? ' ready' : ''}`,
                        type: 'button',
                        'aria-pressed': on ? 'true' : 'false',
                        onclick: () => {
                          hooks.track(q.id);
                          close();
                        },
                      },
                      h('b', null, q.main ? `★ ${q.title}` : q.title),
                      h('span', null, progressLabel(q, st)),
                      h('small', null, `da ${NPCS[q.giver].name} · consigliata fama ${q.level}`),
                    ),
                  );
                }),
              )
            : h('p', { class: 'journal-empty' }, 'Nessuna missione in corso. Cerca gli NPC con il punto esclamativo “!” sopra la testa.'),
        ),
        h('div', { class: 'journal-right' }, cv, h('p', { class: 'journal-legend' }, h('i', { class: 'lg hero' }), 'tu ', h('i', { class: 'lg goal' }), 'obiettivo ', h('i', { class: 'lg npc' }), 'missione ', h('i', { class: 'lg boss' }), 'boss ', h('i', { class: 'lg chest' }), 'forziere ', h('i', { class: 'lg altar' }), 'altare')),
      ),
    ),
  );
  const onKey = (e: KeyboardEvent) => {
    const k = e.key.toLowerCase();
    if (k === 'escape' || k === 'tab' || k === 'm') {
      e.preventDefault();
      e.stopPropagation();
      close();
    }
  };
  window.addEventListener('keydown', onKey, true);
  parent.append(box);
}
