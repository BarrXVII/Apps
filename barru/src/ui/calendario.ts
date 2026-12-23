// Il calendario di Pietranera: l'anno intero in quattro colonne, un giorno per casella, e a destra
// il giorno scelto: che festa è, quando comincia davvero, dove, cosa si fa e cosa si vince.
// Si apre dalla targhetta della stagione nell'HUD e dalla bacheca. Niente scorrimento.
import './stagioni.css';
import { DAYS_PER_SEASON, FESTA_ORA, SEASONS, SEASON_FISH_NOTE, SEASON_FOODS, SEASON_IDS, SEASON_NEWS, calendarAt, festaKey, festaNow, minutesTo, yearDays, type FestaId } from '../game/calendar';
import { ITEM_BY_ID } from '../game/items';
import { COLTURE } from '../game/orto';
import type { Profile } from '../game/save';
import { play } from '../audio';
import { coinIcon, fmt, h } from './dom';
import { panel } from './extras';
import { itemIcon } from './icons';
import { pxIconUrl } from './pxicons';

export const FESTA_ITEM: Record<FestaId, string> = { disgelo: 'ghirlanda-fiori', lanterne: 'lanterna-carta', raccolto: 'torta-zucca', zucche: 'zucca-intagliata', ceppo: 'pan-speziato' };

/** L'immagine di una festa nel calendario. */
const figura = (f: FestaId) => (f === 'disgelo' ? pxIconUrl('primavera') : itemIcon(FESTA_ITEM[f]));

/** Minuti veri detti a parole. */
export function fra(min: number): string {
  if (min < 1) return 'adesso';
  if (min < 60) return `fra ${Math.round(min)} min`;
  const o = Math.floor(min / 60);
  const m = Math.round(min - o * 60);
  return `fra ${o} h${m ? ` ${m} min` : ''}`;
}

const px = (n: string) => h('i', { style: { backgroundImage: `url("${pxIconUrl(n)}")` } });

/** Disegna l'anno a sinistra e il giorno scelto a destra. `sel`: il giorno scelto (numero assoluto). */
export function pagineCalendario(left: HTMLElement, right: HTMLElement, p: Profile, tempo: number, sel: number, pick: (day: number) => void) {
  const giorni = yearDays(tempo);
  const cal = calendarAt(tempo);
  left.replaceChildren(
    h(
      'div',
      { class: 'cal-anno' },
      SEASON_IDS.map((s) => {
        const S = SEASONS[s];
        return h(
          'div',
          { class: `cal-st${cal.season === s ? ' ora' : ''}`, style: { '--sc': S.color } },
          h('span', { class: 'cal-t' }, px(s), S.name),
          giorni
            .filter((g) => g.season === s)
            .map((g) =>
              h(
                'button',
                { class: `cal-g${g.festa ? ' festa' : ''}${g.oggi ? ' oggi' : ''}${g.passato ? ' passato' : ''}${g.day === sel ? ' on' : ''}`, type: 'button', style: g.festa ? { '--fc': g.festa.color } : {}, 'aria-label': `${S.name}, giorno ${g.dayInSeason}${g.festa ? `: ${g.festa.name}` : ''}`, onclick: () => (play('tap'), pick(g.day)) },
                g.oggi ? h('span', { class: 'cal-oggi' }, 'oggi') : null,
                g.festa ? h('img', { src: figura(g.festa.id), alt: '' }) : null,
                g.festa ? h('b', null, g.festa.name.replace(/^(Festa|Notte) /, '$1 ')) : h('small', null, `giorno ${g.dayInSeason}`),
              ),
            ),
        );
      }),
    ),
  );
  const g = giorni.find((q) => q.day === sel) ?? giorni[0];
  const S = SEASONS[g.season];
  if (g.festa) {
    const f = g.festa;
    const ora = festaNow(tempo)?.id === f.id && g.oggi;
    const vinta = (p.feste?.[festaKey(f, tempo)] ?? 0) >= 1;
    const quando = g.passato ? f.anni === undefined ? 'è passata: torna l’anno prossimo' : 'è passata: torna fra due anni' : ora ? 'ADESSO, fino a mezzanotte' : `dalle ${FESTA_ORA}:00 a mezzanotte (${fra(minutesTo(tempo, g.day, FESTA_ORA))})`;
    right.replaceChildren(
      h('div', { class: 'x-big', style: { '--rc': f.color } }, h('img', { src: figura(f.id), alt: '' }), h('div', null, h('b', { style: { color: f.color } }, f.name), h('small', null, `${S.name}, giorno ${g.dayInSeason} di ${DAYS_PER_SEASON}`))),
      h('dl', { class: 'cal-q' }, h('dt', null, 'Quando'), h('dd', null, quando), h('dt', null, 'Dove'), h('dd', null, 'in piazza a Pietranera'), h('dt', null, 'Sfida'), h('dd', null, `${f.challenge}, da Gelsomina`), h('dt', null, 'Premio'), h('dd', null, vinta ? 'già vinto quest’anno!' : [coinIcon(), ` ${fmt(f.reward.coins)} e ${f.reward.n}× ${ITEM_BY_ID[f.reward.item].name}`])),
      h('p', { class: 'x-lore' }, `${f.desc.charAt(0).toUpperCase()}${f.desc.slice(1)}. Al banco: ${f.goods.map((i) => ITEM_BY_ID[i].name.toLowerCase()).join(', ')}.`),
    );
    return;
  }
  const colt = COLTURE.filter((c) => c.stag.includes(g.season)).map((c) => c.nome.toLowerCase());
  right.replaceChildren(
    h('div', { class: 'x-big' }, h('img', { src: pxIconUrl(g.season), alt: '' }), h('div', null, h('b', { style: { color: S.color } }, S.name), h('small', null, `giorno ${g.dayInSeason} di ${DAYS_PER_SEASON}${g.oggi ? ' · oggi' : g.passato ? '' : ` · ${fra(minutesTo(tempo, g.day, 6))}`}`))),
    h('p', { class: 'x-lore' }, `${SEASON_NEWS[g.season].porta}.`),
    h('dl', { class: 'cal-q' }, h('dt', null, 'Orto'), h('dd', null, colt.length ? colt.join(', ') : 'quasi tutto dorme'), h('dt', null, 'Pesca'), h('dd', null, SEASON_FISH_NOTE[g.season]), h('dt', null, 'Locanda'), h('dd', null, SEASON_FOODS[g.season].map((i) => ITEM_BY_ID[i].name.toLowerCase()).join(', '))),
  );
}

/** Il giorno da mostrare all'apertura: oggi se c'è festa, sennò la prossima dell'anno, sennò oggi. */
export function giornoUtile(tempo: number): number {
  const l = yearDays(tempo);
  return (l.find((g) => g.festa && !g.passato) ?? l.find((g) => g.oggi) ?? l[0]).day;
}

export function calendarioDialog(parent: HTMLElement, p: Profile, tempo: () => number, onClose: () => void) {
  const P = panel(parent, 'Calendario di Pietranera', 'cal-panel', onClose);
  let sel = giornoUtile(tempo());
  const render = () => {
    const c = calendarAt(tempo());
    P.sub.textContent = `Anno ${c.year} · una stagione dura ${DAYS_PER_SEASON} giorni, circa un’ora e 40`;
    pagineCalendario(P.left, P.right, p, tempo(), sel, (d) => ((sel = d), render()));
  };
  render();
}
