import { h } from './dom';
import { play } from '../audio';

export interface CoopHooks {
  /** crea la partita; mostra il codice con `shown`, gli errori con `fail`; restituisce come annullare */
  host(shown: (code: string) => void, fail: (msg: string) => void): Promise<() => void>;
  /** nome già scelto (si ricorda fra una partita e l'altra) */
  name: string;
  setName(n: string): void;
  /** scambi rimasti in sospeso: si chiudono quando ci si ricollega con quell'amico */
  waiting?: string[];
  /** si collega col codice di un amico */
  join(code: string, fail: (msg: string) => void): void;
}

/** Finestra "Gioca in 2": crea una partita (e mostra il codice) oppure entra con un codice. */
export function coopDialog(root: HTMLElement, hooks: CoopHooks): { close: () => void; status: (t: string) => void } {
  let cancel: (() => void) | null = null;
  const close = () => {
    cancel?.();
    cancel = null;
    box.remove();
    document.removeEventListener('keydown', onKey);
  };
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape') close();
  };
  const body = h('div', { class: 'coop-body' });
  const status = h('p', { class: 'coop-status', role: 'status' });
  const box = h(
    'div',
    { class: 'modal-back', onclick: (e: Event) => e.target === box && close() },
    h('div', { class: 'modal small coop', role: 'dialog', 'aria-label': 'Gioca in 2' }, h('h2', null, 'Gioca in 2'), body, status, h('button', { class: 'btn ghost wide', type: 'button', onclick: close }, 'Chiudi')),
  );

  const nameIn = h('input', { class: 'coop-input coop-name', type: 'text', maxlength: '12', autocomplete: 'off', spellcheck: 'false', placeholder: 'Il tuo nome', 'aria-label': 'Il tuo nome', value: hooks.name }) as HTMLInputElement;
  nameIn.addEventListener('keydown', (e) => e.stopPropagation());
  /** il nome serve per entrambe le scelte: senza nome non si parte */
  const named = (go: () => void) => () => {
    const v = nameIn.value.replace(/[<>]/g, '').trim().slice(0, 12);
    if (!v) {
      status.textContent = 'Scrivi il tuo nome: lo vedrà l’altro giocatore sopra il tuo eroe.';
      nameIn.focus();
      return;
    }
    hooks.setName(v);
    go();
  };
  const start = () => {
    body.replaceChildren(
      h('label', { class: 'coop-name-row' }, h('span', null, 'Il tuo nome'), nameIn),
      hooks.waiting?.length ? h('p', { class: 'coop-wait' }, `Scambio in sospeso: ${hooks.waiting.slice(0, 2).join(' · ')}${hooks.waiting.length > 2 ? ` e altri ${hooks.waiting.length - 2}` : ''}. Le tue cose sono al sicuro: ricollegatevi e si chiude da solo.`) : h('p', { class: 'coop-tip' }, 'Giocate insieme nello stesso mondo, ognuno dal suo telefono o computer, con la propria squadra.'),
      h('button', { class: 'btn primary wide', type: 'button', onclick: named(hostStep) }, 'Crea una partita', h('small', null, 'ospiti tu: il mondo e i progressi sono i tuoi')),
      h('button', { class: 'btn wide', type: 'button', onclick: named(joinStep) }, 'Entra con un codice', h('small', null, 'ti unisci alla partita di un amico')),
    );
    status.textContent = '';
  };

  const hostStep = async () => {
    play('tap');
    const code = h('div', { class: 'coop-code', 'aria-live': 'polite' }, '····');
    body.replaceChildren(h('p', { class: 'coop-tip' }, 'Di’ questo codice all’altro giocatore:'), code, h('p', { class: 'coop-tip small' }, 'Lui apre Cripta, tocca “Gioca in 2” e poi “Entra con un codice”.'));
    status.textContent = 'Preparo la partita…';
    try {
      cancel = await hooks.host(
        (c) => {
          code.textContent = c;
          status.textContent = 'In attesa che l’altro giocatore entri…';
        },
        (msg) => {
          status.textContent = msg;
        },
      );
    } catch {
      /* il messaggio è già nello stato */
    }
  };

  const joinStep = () => {
    play('tap');
    const input = h('input', { class: 'coop-input', type: 'text', maxlength: '4', autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false', placeholder: 'ABCD', 'aria-label': 'Codice della partita' }) as HTMLInputElement;
    const go = () => {
      const v = input.value.trim().toUpperCase();
      if (!/^[A-Z]{4}$/.test(v)) {
        status.textContent = 'Il codice è di 4 lettere.';
        return;
      }
      status.textContent = 'Mi collego…';
      enter.disabled = true;
      hooks.join(v, (msg) => {
        status.textContent = msg;
        enter.disabled = false;
      });
    };
    input.addEventListener('input', () => (input.value = input.value.toUpperCase().replace(/[^A-Z]/g, '')));
    input.addEventListener('keydown', (e) => {
      e.stopPropagation();
      if (e.key === 'Enter') go();
    });
    const enter = h('button', { class: 'btn primary wide', type: 'button', onclick: go }, 'Entra') as HTMLButtonElement;
    body.replaceChildren(h('p', { class: 'coop-tip' }, 'Scrivi il codice di 4 lettere che vedi sullo schermo dell’altro giocatore:'), input, enter);
    status.textContent = '';
    setTimeout(() => input.focus(), 50);
  };

  start();
  root.append(box);
  document.addEventListener('keydown', onKey);
  return {
    close,
    status: (t) => {
      status.textContent = t;
    },
  };
}
