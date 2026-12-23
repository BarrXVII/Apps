// Le finestre della storia: visioni in seppia, scene d'ingresso dei boss, scelte morali (col voto
// del compagno in due), lettura degli indizi, regali, finali con titoli di coda, il diario dei
// segreti e le battute fra eroi. DOM semplice; ogni finestra resta ferma, scorre solo l'elenco.
import { h } from './dom';
import { play } from '../audio';
import './story.css';

const onKeys = (fn: (e: KeyboardEvent) => void) => {
  window.addEventListener('keydown', fn, true);
  return () => window.removeEventListener('keydown', fn, true);
};

// ───────────────────────── visioni ─────────────────────────

/**
 * Visione del passato: bande nere, titolo, righe narrate a macchina da scrivere. Un tocco
 * completa la riga o passa alla successiva; "Salta" chiude subito. `tint` regola la seppia.
 */
export function visionOverlay(parent: HTMLElement, v: { title: string; lines: string[] }, tint: (k: number) => void, onDone: () => void): () => void {
  let i = 0;
  let shown = 0;
  let done = false;
  let k = 0;
  const text = h('p', { class: 'vis-text' });
  const hint = h('span', { class: 'vis-hint' }, 'Tocca per continuare');
  const box = h(
    'div',
    { class: 'vis-back', role: 'dialog', 'aria-label': v.title },
    h('div', { class: 'cine-bar top' }),
    h('div', { class: 'cine-bar bottom' }),
    h('div', { class: 'vis-card' }, h('small', null, 'Visione'), h('b', null, v.title), text, hint),
    h('button', { class: 'btn tiny cine-skip', type: 'button', onclick: (e: Event) => (e.stopPropagation(), finish()) }, 'Salta ›'),
  );
  // la seppia sale e scende morbida
  let raf = 0;
  let target = 1;
  const fade = () => {
    k += (target - k) * 0.08;
    tint(k);
    if (Math.abs(target - k) > 0.01) raf = requestAnimationFrame(fade);
    else tint(target);
  };
  raf = requestAnimationFrame(fade);
  const timer = window.setInterval(() => {
    const line = v.lines[i] ?? '';
    if (shown < line.length) {
      shown = Math.min(line.length, shown + 1);
      text.textContent = line.slice(0, shown);
    }
  }, 28);
  const next = () => {
    const line = v.lines[i] ?? '';
    if (shown < line.length) {
      shown = line.length;
      text.textContent = line;
      return;
    }
    i++;
    shown = 0;
    if (i >= v.lines.length) finish();
    else play('tap');
  };
  const finish = () => {
    if (done) return;
    done = true;
    window.clearInterval(timer);
    off();
    box.classList.add('out');
    target = 0;
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(fade);
    setTimeout(() => {
      box.remove();
      document.body.classList.remove('cine');
      tint(0);
      onDone();
    }, 450);
  };
  box.addEventListener('pointerdown', (e) => {
    if ((e.target as HTMLElement).closest('.cine-skip')) return;
    e.preventDefault();
    next();
  });
  const off = onKeys((e) => {
    if (e.key === 'Escape') finish();
    else if (e.key === ' ' || e.key === 'Enter' || e.key === 'f' || e.key === 'F') next();
    else return;
    e.preventDefault();
    e.stopPropagation();
  });
  parent.append(box);
  document.body.classList.add('cine');
  play('arrivo');
  return finish;
}

// ───────────────────────── scena d'ingresso dei boss ─────────────────────────

/** Bande nere che entrano, cartello col nome del boss e la sua frase. Un tocco o un tasto la salta. */
export function bossIntroOverlay(parent: HTMLElement, b: { title: string; epithet: string; line: string; color: string }, secs: number, onDone: () => void): () => void {
  let done = false;
  const card = h(
    'div',
    { class: 'boss-card', style: { '--bc': b.color } },
    h('small', null, b.epithet),
    h('b', null, b.title),
    h('i', { class: 'boss-rule', 'aria-hidden': 'true' }),
    h('em', null, `«${b.line}»`),
  );
  const box = h(
    'div',
    { class: 'boss-intro', role: 'dialog', 'aria-label': b.title },
    h('div', { class: 'cine-bar top' }),
    h('div', { class: 'cine-bar bottom' }),
    card,
    h('button', { class: 'btn tiny cine-skip', type: 'button' }, 'Salta ›'),
  );
  const finish = () => {
    if (done) return;
    done = true;
    off();
    clearTimeout(t);
    box.classList.add('out');
    setTimeout(() => {
      box.remove();
      document.body.classList.remove('cine');
      onDone();
    }, 380);
  };
  box.addEventListener('pointerdown', (e) => (e.preventDefault(), finish()));
  const off = onKeys((e) => {
    e.preventDefault();
    e.stopPropagation();
    finish();
  });
  const t = setTimeout(finish, secs * 1000);
  parent.append(box);
  document.body.classList.add('cine');
  return finish;
}

// ───────────────────────── scelte morali ─────────────────────────

export interface ChoiceView {
  speaker: string;
  role: string;
  title: string;
  text: string;
  hearts?: number;
  options: { id: string; label: string }[];
  /** "Ci devo pensare": chiude senza scegliere */
  later?: boolean;
  /** riga sotto il testo (es. chi decide in due) */
  note?: string;
}

/** Finestra di una scelta morale. Restituisce come mostrare il voto del compagno e come chiuderla. */
export function choiceDialog(parent: HTMLElement, c: ChoiceView, onPick: (id: string | null) => void): { vote(label: string): void; close(): void } {
  let done = false;
  const vote = h('p', { class: 'ch-vote', hidden: true });
  const pick = (id: string | null) => {
    if (done) return;
    done = true;
    off();
    box.remove();
    play('tap');
    onPick(id);
  };
  const opts = c.options.map((o, i) => h('button', { class: 'btn ch-opt', type: 'button', onclick: () => pick(o.id) }, h('span', { class: 'dlg-key' }, String(i + 1)), o.label));
  if (c.later) opts.push(h('button', { class: 'btn ghost ch-opt', type: 'button', onclick: () => pick(null) }, h('span', { class: 'dlg-key' }, String(opts.length + 1)), 'Ci devo pensare'));
  const text = h('p', { class: 'dlg-text' });
  const box = h(
    'div',
    { class: 'dlg-back' },
    h(
      'div',
      { class: 'dlg choice', role: 'dialog', 'aria-label': c.title },
      h('div', { class: 'dlg-head' }, h('b', null, c.speaker), h('span', null, c.role), c.hearts !== undefined ? heartsEl(c.hearts) : null, h('em', { class: 'main' }, `⚖ ${c.title}`)),
      text,
      c.note ? h('p', { class: 'ch-note' }, c.note) : null,
      vote,
      h('div', { class: 'dlg-choices ch-list' }, opts),
    ),
  );
  let i = 0;
  const timer = window.setInterval(() => {
    i = Math.min(c.text.length, i + 2);
    text.textContent = c.text.slice(0, i);
    if (i >= c.text.length) window.clearInterval(timer);
  }, 16);
  text.addEventListener('click', () => {
    i = c.text.length;
    text.textContent = c.text;
  });
  const off = onKeys((e) => {
    const n = Number(e.key);
    if (n >= 1 && n <= opts.length) {
      e.preventDefault();
      e.stopPropagation();
      opts[n - 1].click();
    } else if (e.key === 'Escape' && c.later) {
      e.preventDefault();
      e.stopPropagation();
      pick(null);
    } else if (e.key === 'f' || e.key === 'F' || e.key === ' ') {
      e.preventDefault();
      e.stopPropagation();
      i = c.text.length;
      text.textContent = c.text;
    }
  });
  parent.append(box);
  return {
    vote(label: string) {
      vote.hidden = false;
      vote.textContent = label;
    },
    close() {
      if (done) return;
      done = true;
      window.clearInterval(timer);
      off();
      box.remove();
    },
  };
}

export function heartsEl(n: number): HTMLElement {
  return h('span', { class: 'hearts', 'aria-label': `Amicizia ${n} cuori su 5`, title: `Amicizia: ${n}/5` }, '♥'.repeat(n), h('i', null, '♥'.repeat(Math.max(0, 5 - n))));
}

// ───────────────────────── lettura di un indizio ─────────────────────────

export function readDialog(parent: HTMLElement, r: { kind: string; title: string; text: string; foot?: string }, onClose: () => void): void {
  const close = () => {
    off();
    box.remove();
    onClose();
  };
  const box = h(
    'div',
    { class: 'modal-back' },
    h(
      'div',
      { class: 'modal small parchment', role: 'dialog', 'aria-label': r.title },
      h('small', { class: 'pa-kind' }, r.kind),
      h('h2', null, r.title),
      h('div', { class: 'pa-scroll' }, h('p', { class: 'pa-text' }, r.text)),
      r.foot ? h('p', { class: 'pa-foot' }, r.foot) : null,
      h('button', { class: 'btn primary wide', type: 'button', onclick: close }, 'Chiudi'),
    ),
  );
  const off = onKeys((e) => {
    if (e.key === 'Escape' || e.key === 'Enter') {
      e.preventDefault();
      e.stopPropagation();
      close();
    }
  });
  parent.append(box);
  play('forziere');
}

// ───────────────────────── regali ─────────────────────────

export interface GiftItem {
  id: string;
  name: string;
  n: number;
  icon: string;
  liked: boolean;
}

/** Scegli cosa regalare dalla bisaccia. Titolo e pulsanti fermi, scorre solo l'elenco. */
export function giftDialog(parent: HTMLElement, who: string, items: GiftItem[], onPick: (id: string | null) => void): void {
  let done = false;
  const pick = (id: string | null) => {
    if (done) return;
    done = true;
    off();
    box.remove();
    onPick(id);
  };
  const list = h(
    'div',
    { class: 'gift-list' },
    items.length
      ? items.map((it) =>
          h(
            'button',
            { class: `gift-row${it.liked ? ' liked' : ''}`, type: 'button', onclick: () => pick(it.id) },
            h('img', { src: it.icon, alt: '', width: 28, height: 28 }),
            h('span', null, it.name),
            h('em', null, `×${it.n}`),
          ),
        )
      : h('p', { class: 'journal-empty' }, 'La bisaccia è vuota: niente da regalare.'),
  );
  const box = h(
    'div',
    { class: 'modal-back' },
    h(
      'div',
      { class: 'modal small gift', role: 'dialog', 'aria-label': `Regalo per ${who}` },
      h('h2', null, `Un regalo per ${who}`),
      h('p', { class: 'save-sub' }, 'Un regalo al giorno. Ognuno ha i suoi gusti: chiedi in giro.'),
      list,
      h('button', { class: 'btn ghost wide', type: 'button', onclick: () => pick(null) }, 'Lascia stare'),
    ),
  );
  const off = onKeys((e) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      pick(null);
    }
  });
  parent.append(box);
}

// ───────────────────────── finale ─────────────────────────

/**
 * Il finale: la scena (righe una alla volta su fondo nero), l'epilogo e i titoli di coda.
 * Un tocco avanza; "Salta" va direttamente ai titoli e poi chiude.
 */
export function endingOverlay(parent: HTMLElement, e: { title: string; scene: string[]; epilogue: string[] }, credits: [string, string][], onDone: () => void): void {
  const pages: { cls: string; head?: string; text: string }[] = [
    { cls: 'end-title', head: 'Finale', text: e.title },
    ...e.scene.map((t) => ({ cls: 'end-scene', text: t })),
    { cls: 'end-title', head: 'Epilogo', text: 'Dopo la guerra' },
    ...e.epilogue.map((t) => ({ cls: 'end-epi', text: t })),
  ];
  let i = 0;
  let done = false;
  const page = h('div', { class: 'end-page' });
  const box = h('div', { class: 'end-back', role: 'dialog', 'aria-label': e.title }, page, h('button', { class: 'btn tiny cine-skip', type: 'button', onclick: (ev: Event) => (ev.stopPropagation(), rollCredits()) }, 'Salta ›'));
  const show = () => {
    const p = pages[i];
    page.className = `end-page ${p.cls}`;
    page.replaceChildren(p.head ? h('small', null, p.head) : '', h('p', null, p.text));
    void page.offsetWidth;
    page.classList.add('in');
  };
  const rollCredits = () => {
    if (done) return;
    done = true;
    box.onclick = null;
    page.className = 'end-page end-credits in';
    const roll = h('div', { class: 'credits-roll' }, credits.map(([a, b]) => h('div', { class: 'cr' }, h('small', null, a), h('b', null, b))));
    page.replaceChildren(roll);
    const end = () => {
      off();
      box.classList.add('out');
      setTimeout(() => {
        box.remove();
        onDone();
      }, 600);
    };
    const t = setTimeout(end, 14000);
    box.addEventListener('click', () => (clearTimeout(t), end()), { once: true });
  };
  box.onclick = () => {
    if (done) return;
    i++;
    if (i >= pages.length) rollCredits();
    else show();
  };
  const off = onKeys((ev) => {
    if (ev.key === 'Escape') rollCredits();
    else if (ev.key === ' ' || ev.key === 'Enter') box.click();
    else return;
    ev.preventDefault();
    ev.stopPropagation();
  });
  show();
  parent.append(box);
  play('vittoria');
}

// ───────────────────────── diario dei segreti ─────────────────────────

export interface StoryJournalData {
  seal: number;
  fountain: string;
  clues: { title: string; kind: string; text: string | null; where: string }[];
  secret: { title: string; text: string } | null;
  bonds: { name: string; title: string; hearts: number; perk: string }[];
  choices: { title: string; text: string }[];
  ending: string | null;
}

/** Il diario dei segreti: tre schede (Misteri, Legami, Scelte). Testata ferma, scorre solo l'elenco. */
export function storyJournal(parent: HTMLElement, d: StoryJournalData, onClose: () => void): void {
  let tab: 'misteri' | 'legami' | 'scelte' = 'misteri';
  const body = h('div', { class: 'sj-list' });
  const tabs = h('div', { class: 'sj-tabs' });
  const close = () => {
    off();
    box.remove();
    onClose();
  };
  const found = d.clues.filter((c) => c.text).length;
  const render = () => {
    tabs.replaceChildren(
      ...(
        [
          ['misteri', `Misteri ${found}/${d.clues.length}`],
          ['legami', 'Legami'],
          ['scelte', `Scelte ${d.choices.length}`],
        ] as const
      ).map(([id, label]) => h('button', { class: `btn tiny${tab === id ? ' primary' : ''}`, type: 'button', onclick: () => ((tab = id), play('tap'), render()) }, label)),
    );
    if (tab === 'misteri') {
      body.replaceChildren(
        h('div', { class: 'sj-seal' }, h('b', null, `Sigillo: ${'◆'.repeat(d.seal)}${'◇'.repeat(7 - d.seal)}`), h('span', null, d.fountain)),
        d.secret ? h('div', { class: 'sj-secret' }, h('b', null, `✦ ${d.secret.title}`), h('p', null, d.secret.text)) : '',
        ...d.clues.map((c) =>
          h(
            'div',
            { class: `sj-clue${c.text ? '' : ' locked'}` },
            h('b', null, c.text ? c.title : '???'),
            h('small', null, c.text ? c.kind : c.where),
            c.text ? h('p', null, c.text) : null,
          ),
        ),
      );
    } else if (tab === 'legami') {
      body.replaceChildren(
        ...(d.bonds.length
          ? d.bonds.map((b) => h('div', { class: 'sj-bond' }, h('b', null, b.name), h('small', null, b.title), heartsEl(b.hearts), h('p', null, b.perk)))
          : [h('p', { class: 'journal-empty' }, 'Parla con gli abitanti ogni giorno e fai qualche regalo: le amicizie crescono.')]),
      );
    } else {
      body.replaceChildren(
        ...(d.choices.length ? d.choices.map((c) => h('div', { class: 'sj-clue' }, h('b', null, `⚖ ${c.title}`), h('p', null, c.text))) : [h('p', { class: 'journal-empty' }, 'Nessuna scelta ancora. Arriveranno, e peseranno.')]),
        d.ending ? h('div', { class: 'sj-secret' }, h('b', null, 'Finale raggiunto'), h('p', null, d.ending)) : '',
      );
    }
    body.scrollTop = 0;
  };
  const box = h(
    'div',
    { class: 'modal-back' },
    h(
      'div',
      { class: 'modal sj', role: 'dialog', 'aria-label': 'Segreti di Pietranera' },
      h('button', { class: 'icon-btn close', type: 'button', 'aria-label': 'Chiudi', onclick: close }, '×'),
      h('h2', null, 'Segreti di Pietranera'),
      tabs,
      body,
    ),
  );
  const off = onKeys((e) => {
    if (e.key === 'Escape' || e.key === 'Tab') {
      e.preventDefault();
      e.stopPropagation();
      close();
    }
  });
  render();
  parent.append(box);
}

// ───────────────────────── battute fra eroi ─────────────────────────

let bubbleEl: HTMLElement | null = null;
let bubbleT = 0;
let bubbleRaf = 0;
let bubbleFine: (() => void) | undefined;

/** Una nuvoletta resta in vista almeno così (secondi di fila), qualunque cosa succeda intorno. */
export const BANTER_MIN = 2.5;

/** Si legge davvero: non è spenta, né coperta da una finestra, né senza posto fra le scritte dell'HUD. */
const siLegge = (el: HTMLElement) =>
  !el.hidden && !document.hidden && getComputedStyle(el).visibility !== 'hidden' && !document.body.classList.contains('cine');

/**
 * Una battuta in una nuvoletta piccola in alto al centro (l'HUD la sposta se copre altro).
 * Il tempo passa solo mentre si legge: se una finestra o un avviso la copre prima che siano passati
 * BANTER_MIN secondi di fila, quando torna ricomincia da capo. `fine` dice che ha finito.
 */
export function banterBubble(name: string, img: string, text: string, color: string, secs: number, fine?: () => void): void {
  if (!bubbleEl) {
    bubbleEl = h('div', { class: 'banter', role: 'status', 'aria-live': 'polite' });
    document.body.append(bubbleEl);
  }
  const el = bubbleEl;
  el.replaceChildren(img ? h('img', { src: img, alt: '', width: 30, height: 30 }) : '', h('div', null, h('b', { style: { color } }, name), h('span', null, text)));
  el.classList.remove('out');
  el.hidden = false;
  void el.offsetWidth;
  el.classList.add('in');
  clearTimeout(bubbleT);
  cancelAnimationFrame(bubbleRaf);
  bubbleFine = fine;
  const durata = Math.max(BANTER_MIN, secs);
  let vista = 0;
  let prima = performance.now();
  let guarda = 0;
  const passo = (ora: number) => {
    const dt = Math.min(0.1, (ora - prima) / 1000);
    prima = ora;
    guarda -= dt;
    // chiedere lo stile costa: bastano poche volte al secondo
    if (guarda <= 0) {
      guarda = 0.1;
      if (siLegge(el)) vista += 0.1;
      else if (vista < BANTER_MIN) vista = 0;
    }
    if (vista < durata) {
      bubbleRaf = requestAnimationFrame(passo);
      return;
    }
    el.classList.remove('in');
    el.classList.add('out');
    bubbleT = window.setTimeout(() => {
      el.hidden = true;
      const f = bubbleFine;
      bubbleFine = undefined;
      f?.();
    }, 400);
  };
  bubbleRaf = requestAnimationFrame(passo);
}

export function hideBanter(): void {
  cancelAnimationFrame(bubbleRaf);
  clearTimeout(bubbleT);
  if (bubbleEl) bubbleEl.hidden = true;
  const f = bubbleFine;
  bubbleFine = undefined;
  f?.();
}
