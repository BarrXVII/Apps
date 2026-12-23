// Piccolo aiuto per costruire elementi DOM senza framework.
type Child = Node | string | number | null | undefined | false;

export function h<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  attrs: Record<string, unknown> | null = null,
  ...children: (Child | Child[])[]
): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  if (attrs) {
    for (const [k, v] of Object.entries(attrs)) {
      if (v === undefined || v === null || v === false) continue;
      if (k === 'class') el.className = String(v);
      else if (k === 'style' && typeof v === 'object') {
        for (const [sk, sv] of Object.entries(v as Record<string, string>)) {
          if (sk.startsWith('--')) el.style.setProperty(sk, String(sv));
          else (el.style as unknown as Record<string, string>)[sk] = String(sv);
        }
      }
      else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2).toLowerCase(), v as EventListener);
      else if (k === 'html') el.innerHTML = String(v);
      else el.setAttribute(k, v === true ? '' : String(v));
    }
  }
  for (const c of children.flat()) {
    if (c === null || c === undefined || c === false) continue;
    el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
  return el;
}

export function clear(el: Element) {
  while (el.firstChild) el.firstChild.remove();
}

/** Testata uguale per tutte le finestre: titolo, una riga piccola o quello che serve, e la chiusura in alto a destra. */
export function testata(titolo: string, sotto: Child, chiudi: () => void, ...altro: Child[]): HTMLElement {
  return h(
    'div',
    { class: 'x-head' },
    h('h2', null, titolo),
    h('span', { class: 'x-sub' }, sotto),
    ...altro,
    h('button', { class: 'btn tiny ghost x-chiudi', type: 'button', 'aria-label': 'Chiudi', onclick: chiudi }, '✕'),
  );
}

export function coinIcon(): HTMLSpanElement {
  return h('span', { class: 'coin-icon', 'aria-hidden': 'true' });
}

/** Livello della carta con la barra delle carte doppie verso il prossimo. */
export function levelTag(level: number, progress: number | null, max: number): HTMLSpanElement {
  return h(
    'span',
    { class: `lvl${level >= max ? ' max' : ''}`, 'aria-label': `Livello ${level}${level >= max ? ', massimo' : ''}` },
    h('b', null, `Liv. ${level}`),
    progress !== null && level < max ? h('span', { class: 'lvl-bar' }, h('i', { style: { width: `${Math.round(Math.min(1, progress) * 100)}%` } })) : null,
  );
}


export function fmt(n: number): string {
  return Math.round(n).toLocaleString('it-IT');
}

/**
 * Riga guida: un suggerimento sul passo successivo, che cambia con quello che si sta facendo
 * (non è un tutorial: dice solo "cosa puoi fare adesso"). Quando il testo cambia, si riaccende.
 */
export function guideLine(): { el: HTMLDivElement; set(text: string, step?: number): void } {
  const txt = h('span', { class: 'guide-txt' });
  const num = h('b', { class: 'guide-step' });
  const el = h('div', { class: 'guide', role: 'status' }, num, txt);
  let last = '';
  return {
    el,
    set(text: string, step?: number) {
      num.textContent = step ? String(step) : '›';
      num.classList.toggle('n', !!step);
      if (text === last) return;
      last = text;
      txt.textContent = text;
      el.classList.remove('pop');
      void el.offsetWidth;
      el.classList.add('pop');
    },
  };
}
