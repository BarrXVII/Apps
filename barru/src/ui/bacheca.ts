// La bacheca di Pietranera (in piazza e in municipio): tre schede con la stessa cornice ferma.
// Incarichi del giorno (daily.ts), commissioni dei paesani e taglie (bacheca.ts). Scorre solo l'elenco.
import { reato, quanti, type BachecaState, type Commissione, type Taglia } from '../game/bacheca';
import { taskText, type DailyState, type DailyTask } from '../game/daily';
import { TRAITS } from '../game/elites';
import { ITEM_BY_ID } from '../game/items';
import { isMat } from '../game/materials';
import { COLTURA_BY_ID } from '../game/orto';
import { REGIONS } from '../game/overworld';
import { NPCS } from '../game/quests';
import { RICHIESTE } from '../game/bacheca';
import type { Profile } from '../game/save';
import { enemyPortrait } from '../render/portraits';
import { play, playBanco } from '../audio';
import { coinIcon, fmt, h } from './dom';
import { bar, panel, row, tabBar } from './extras';
import { itemIcon } from './icons';
import { giornoUtile, pagineCalendario } from './calendario';

export type BoardTab = 'incarichi' | 'commissioni' | 'taglie' | 'feste';

export interface BoardHooks {
  state(): DailyState;
  claim(t: DailyTask): string;
  bacheca(): BachecaState;
  /** consegna la roba: messaggio, o errore con il punto esclamativo davanti */
  consegna(c: Commissione): { err?: string; ok?: string };
  riscuoti(t: Taglia): { err?: string; ok?: string };
  /** tempo del mondo, per la pagina delle feste */
  tempo(): number;
  /** nota sul boss di una taglia (via per ora, grado con cui torna) */
  boss(id: string): string;
  onClose(): void;
}

const premio = (coins: number, xp: number, ...altro: (HTMLElement | null)[]) => h('ul', { class: 'inv-fx board-premio' }, h('li', null, h('span', { class: 'x-price' }, coinIcon(), fmt(coins)), ' monete'), h('li', null, `${xp} XP`), ...altro);
const icona = (id: string) => h('img', { src: itemIcon(id), alt: '', class: 'inline-ic' });

export function boardDialog(parent: HTMLElement, p: Profile, hooks: BoardHooks, start: BoardTab = 'incarichi') {
  const P = panel(parent, 'Bacheca di Pietranera', 'board-panel', hooks.onClose);
  let tab: BoardTab = start;
  const sel: Record<BoardTab, number> = { incarichi: 0, commissioni: 0, taglie: 0, feste: giornoUtile(hooks.tempo()) };
  /** commissioni che si potevano già chiudere quando si è letto il foglio */
  const subito = new Set(hooks.bacheca().com.filter((c) => !c.fatta && quanti(p, c.item) >= c.n).map((c) => c.id));

  const incarichi = () => {
    const st = hooks.state();
    st.tasks.forEach((t, i) => {
      const done = t.n >= t.goal;
      P.left.append(
        h(
          'button',
          { class: `x-trophy task${t.claimed ? ' done' : done ? ' ready' : ''}${sel.incarichi === i ? ' on' : ''}`, type: 'button', onclick: () => (play('tap'), (sel.incarichi = i), render()), style: `animation-delay:${i * 40}ms` },
          h('span', { class: 'x-medal' }, t.claimed ? '★' : done ? '!' : '✎'),
          h('div', { class: 'x-txt' }, h('b', null, taskText(t)), bar(t.n, t.goal)),
        ),
      );
    });
    const t = st.tasks[sel.incarichi];
    if (!t) return;
    const done = t.n >= t.goal;
    P.right.append(
      h('div', { class: 'x-big' }, h('span', { class: 'x-medal big' }, t.claimed ? '★' : done ? '!' : '✎'), h('div', null, h('b', null, taskText(t)), h('small', null, t.claimed ? 'Riscosso' : done ? 'Completato: riscuoti!' : 'In corso'))),
      bar(t.n, t.goal),
      premio(t.coins, t.xp, t.item ? h('li', null, icona(t.item), ITEM_BY_ID[t.item]?.name ?? t.item) : null),
      h('div', { class: 'inv-actions' }, h('button', { class: 'btn primary', type: 'button', disabled: !done || t.claimed, onclick: () => (P.note(hooks.claim(t), true), play('trofeo'), render()) }, t.claimed ? 'Già riscosso' : done ? 'Riscuoti' : 'Non ancora')),
    );
  };

  const commissioni = () => {
    const list = hooks.bacheca().com;
    list.forEach((c, i) => {
      const n = quanti(p, c.item);
      const ok = n >= c.n;
      P.left.append(
        row({
          icon: itemIcon(c.item),
          name: `${ITEM_BY_ID[c.item].name}${c.n > 1 ? ` ×${c.n}` : ''}`,
          sub: `Per ${NPCS[c.npc].name}`,
          tag: c.fatta ? 'consegnata' : ok ? 'pronta!' : `${n}/${c.n}`,
          color: c.fatta ? '#6a6458' : ok ? '#7dff9a' : '#e0b070',
          on: sel.commissioni === i,
          dim: c.fatta,
          onclick: () => (play('tap'), (sel.commissioni = i), render()),
          delay: i * 40,
        }),
      );
    });
    const c = list[sel.commissioni];
    if (!c) return;
    const npc = NPCS[c.npc];
    const n = quanti(p, c.item);
    const ok = n >= c.n;
    P.right.append(
      h('div', { class: 'x-big' }, h('img', { src: itemIcon(c.item), alt: '' }), h('div', null, h('b', null, npc.name), h('small', null, c.fatta ? 'Consegnata: grazie!' : `Chiede: ${ITEM_BY_ID[c.item].name.toLowerCase()} · ${Math.min(n, 99)}/${c.n}`))),
      h('p', { class: 'x-lore' }, c.fatta ? '«Sapevo di potermi fidare. Un bicchiere alla locanda, quando vuoi.»' : ok && subito.has(c.id) ? '«Ce l’hai già? E io che mi ero preparato tutto il discorso!»' : `«${RICHIESTE[c.r]?.item === c.item ? RICHIESTE[c.r].frase : 'Mi serve, e in fretta.'}»`),
      premio(c.coins, c.xp, c.seme ? h('li', null, icona(COLTURA_BY_ID[c.seme].item), `3 semi: ${COLTURA_BY_ID[c.seme].name.toLowerCase()}`) : null, h('li', null, `Simpatia di ${npc.name}`)),
      h(
        'div',
        { class: 'inv-actions' },
        h(
          'button',
          {
            class: 'btn primary',
            type: 'button',
            disabled: c.fatta || !ok,
            onclick: () => {
              const r = hooks.consegna(c);
              P.note(r.err ?? r.ok ?? '', !r.err);
              if (!r.err) playBanco('sigillo');
              render();
            },
          },
          c.fatta ? 'Già consegnata' : ok ? 'Consegna' : isMat(c.item) ? 'Ti mancano materiali' : 'Non ne hai abbastanza',
        ),
      ),
    );
  };

  const taglie = () => {
    const list = hooks.bacheca().tag;
    list.forEach((t, i) =>
      P.left.append(
        row({
          icon: enemyPortrait(t.enemy),
          name: t.name,
          sub: `${REGIONS[t.region].name} · ${t.kind === 'boss' ? 'boss' : TRAITS[t.trait!].name.toLowerCase()}`,
          tag: t.riscossa ? 'riscossa' : t.presa ? 'riscuoti!' : h('span', { class: 'x-price' }, coinIcon(), fmt(t.coins)),
          color: t.riscossa ? '#6a6458' : t.presa ? '#7dff9a' : t.kind === 'boss' ? '#ff5a4a' : TRAITS[t.trait!].color,
          on: sel.taglie === i,
          dim: t.riscossa,
          onclick: () => (play('tap'), (sel.taglie = i), render()),
          delay: i * 40,
        }),
      ),
    );
    const t = list[sel.taglie];
    if (!t) return;
    const tr = t.trait ? TRAITS[t.trait] : null;
    P.right.append(
      // il manifesto: carta, ritratto, nome e reato
      h(
        'div',
        { class: `manifesto${t.presa ? ' preso' : ''}` },
        h('span', { class: 'mf-t' }, t.presa ? 'Catturato' : 'Ricercato'),
        h('img', { src: enemyPortrait(t.enemy), alt: '' }),
        h('div', { class: 'mf-x' }, h('b', null, t.name), h('small', null, reato(t))),
      ),
      h('p', { class: 'x-hint' }, t.presa ? (t.riscossa ? 'Ricompensa riscossa.' : 'La ricompensa ti aspetta.') : `${REGIONS[t.region].name}${tr ? `: il suo covo è segnato sulla mappa. ${tr.name}: ${tr.desc.charAt(0).toLowerCase()}${tr.desc.slice(1)}` : `. ${hooks.boss(t.enemy)}`}`),
      premio(t.coins, t.xp, t.mat ? h('li', null, icona(t.mat.id), `${ITEM_BY_ID[t.mat.id].name}${t.mat.n > 1 ? ` ×${t.mat.n}` : ''}`) : null),
      h(
        'div',
        { class: 'inv-actions' },
        h(
          'button',
          {
            class: 'btn primary',
            type: 'button',
            disabled: !t.presa || t.riscossa,
            onclick: () => {
              const r = hooks.riscuoti(t);
              P.note(r.err ?? r.ok ?? '', !r.err);
              if (!r.err) play('trofeo');
              render();
            },
          },
          t.riscossa ? 'Già riscossa' : t.presa ? 'Riscuoti la taglia' : 'Ancora in libertà',
        ),
      ),
    );
  };

  const feste = () => {
    P.sub.textContent = 'Le feste si fanno in piazza, dalle 9 a mezzanotte';
    pagineCalendario(P.left, P.right, p, hooks.tempo(), sel.feste, (d) => ((sel.feste = d), render()));
  };

  const render = () => {
    const now = new Date();
    const left = 24 * 60 - (now.getHours() * 60 + now.getMinutes());
    P.sub.textContent = `Fogli nuovi tra ${Math.floor(left / 60)} h ${left % 60} min`;
    const b = hooks.bacheca();
    const da = { incarichi: hooks.state().tasks.filter((t) => t.n >= t.goal && !t.claimed).length, commissioni: b.com.filter((c) => !c.fatta && quanti(p, c.item) >= c.n).length, taglie: b.tag.filter((t) => t.presa && !t.riscossa).length, feste: 0 };
    const nome = (k: BoardTab, s: string) => (da[k] ? `${s} (${da[k]})` : s);
    tabBar(P.tabs, [['incarichi', nome('incarichi', 'Incarichi')], ['commissioni', nome('commissioni', 'Commissioni')], ['taglie', nome('taglie', 'Taglie')], ['feste', 'Feste']], tab, (k) => ((tab = k as BoardTab), playBanco('pagina'), render()));
    P.left.textContent = P.right.textContent = '';
    ({ incarichi, commissioni, taglie, feste })[tab]();
  };
  render();
}
