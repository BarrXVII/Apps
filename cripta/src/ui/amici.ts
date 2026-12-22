// Schermata Amici e avvisi piccoli (inviti, richieste di entrare).
import './amici.css';
import { h, testata } from './dom';
import { play } from '../audio';
import { HERO_BY_ID } from '../game/heroes';
import { portrait } from '../render/portraits';
import type { Amici, Presenza } from '../net/amici';

export interface AmiciHooks {
  nome: string;
  setNome(n: string): void;
  /** codice dell'amico con cui si sta già giocando */
  insieme(): string | null;
  /** collegati, ma il mondo non è ancora partito */
  inLobby(): boolean;
  /** codice dell'amico invitato, in attesa di risposta */
  invitato(): string | null;
  /** posso invitare o entrare adesso? (no se la partita in due è già piena) */
  pieno(): boolean;
  invita(codice: string): void;
  chiedi(codice: string): void;
  annulla(): void;
  toast(t: string): void;
  onClose(): void;
}

const volto = (eroe: string | undefined, skin: string | undefined) => {
  const def = eroe ? HERO_BY_ID[eroe] : undefined;
  return def ? h('img', { src: portrait(def.id, skin && def.skins.some((s) => s.id === skin) ? skin : 'base'), alt: '' }) : h('span', { class: 'am-ignoto', 'aria-hidden': 'true' }, '👥');
};

export function doveTesto(p: Presenza): string {
  if (p.dove === 'menu') return 'nel menu';
  if (p.dove === 'indue') return 'sta giocando in due';
  return p.luogo ? p.luogo : 'nel suo mondo';
}

export function vistoTesto(t: number | undefined, ora = Date.now()): string {
  if (!t) return 'mai visto online';
  const m = Math.floor((ora - t) / 60000);
  if (m < 2) return 'online poco fa';
  if (m < 60) return `online ${m} minuti fa`;
  const o = Math.floor(m / 60);
  if (o < 24) return o === 1 ? 'online un’ora fa' : `online ${o} ore fa`;
  const g = Math.floor(o / 24);
  return g === 1 ? 'online ieri' : `online ${g} giorni fa`;
}

const RETE: Record<string, string> = {
  spento: '',
  collego: 'Mi collego…',
  pronto: '',
  occupato: 'Il tuo codice risulta ancora in uso (forse il gioco è aperto altrove): riprovo da solo.',
  'senza-rete': 'Non riesco a collegarmi: controlla internet. Riprovo da solo.',
};

export function amiciDialog(root: HTMLElement, am: Amici, hooks: AmiciHooks): { close(): void; refresh(): void } {
  let scheda: 'amici' | 'richieste' | 'bloccati' = am.r.richieste.length ? 'richieste' : 'amici';
  /** riga aperta con Rimuovi e Blocca */
  let aperto = '';
  let messaggio = '';
  const close = () => {
    clearInterval(giro);
    salvaNome();
    box.remove();
    document.removeEventListener('keydown', onKey);
    hooks.onClose();
  };
  const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close();

  const nome = h('input', { type: 'text', maxlength: '12', autocomplete: 'off', spellcheck: 'false', placeholder: 'Come ti chiami?', 'aria-label': 'Il tuo nome', value: hooks.nome }) as HTMLInputElement;
  const salvaNome = () => {
    const v = nome.value.replace(/[<>]/g, '').trim().slice(0, 12);
    if (v) hooks.setNome(v);
    return !!v;
  };
  nome.addEventListener('keydown', (e) => e.stopPropagation());
  nome.addEventListener('change', salvaNome);
  const cifre = h('input', { class: 'am-cifre', type: 'text', inputmode: 'numeric', maxlength: '4', autocomplete: 'off', placeholder: '0000', 'aria-label': 'Codice dell’amico' }) as HTMLInputElement;
  cifre.addEventListener('input', () => (cifre.value = cifre.value.replace(/\D/g, '')));
  const conNome = (f: () => void) => () => {
    play('tap');
    if (!salvaNome()) {
      messaggio = 'Prima scrivi il tuo nome, così ti riconoscono.';
      nome.focus();
      return refresh();
    }
    f();
  };
  const aggiungi = conNome(() => {
    const err = am.aggiungi(cifre.value);
    messaggio = err ?? 'Richiesta mandata: arriva appena siete online tutti e due.';
    if (!err) {
      cifre.value = '';
      cifre.blur();
      scheda = 'amici';
    }
    refresh();
  });
  cifre.addEventListener('keydown', (e) => {
    e.stopPropagation();
    if (e.key === 'Enter') aggiungi();
  });

  const codice = h('div', { class: 'am-codice' });
  const stato = h('div', { class: 'am-stato', role: 'status' });
  const copia = async () => {
    play('tap');
    try {
      await navigator.clipboard.writeText(am.r.codice);
      messaggio = 'Codice copiato!';
    } catch {
      messaggio = `Il tuo codice è ${am.r.codice}`;
    }
    refresh();
  };
  const condividi = () => {
    play('tap');
    void navigator.share?.({ text: `Giochiamo a Cripta! Aggiungimi agli amici: il mio codice è ${am.r.codice}`, url: location.origin + location.pathname }).catch(() => {});
  };
  const nascosto = h('button', { class: 'btn tiny ghost', type: 'button', onclick: () => (play('tap'), am.nascondi(!am.r.nascosto), refresh()) });
  const schede = h('div', { class: 'am-schede' });
  const lista = h('div', { class: 'am-lista' });
  const box = h(
    'div',
    { class: 'modal-back', onclick: (e: Event) => e.target === box && close() },
    h(
      'div',
      { class: 'modal amici', role: 'dialog', 'aria-label': 'Amici' },
      testata('Amici', null, close),
      h(
        'div',
        { class: 'am-corpo' },
        h(
          'section',
          { class: 'am-io' },
          h('div', { class: 'am-riga' }, h('label', null, 'Nome'), nome),
          h('span', { class: 'am-tit' }, 'Il tuo codice'),
          codice,
          h('div', { class: 'am-riga' }, h('button', { class: 'btn tiny', type: 'button', onclick: copia }, 'Copia'), typeof navigator.share === 'function' ? h('button', { class: 'btn tiny', type: 'button', onclick: condividi }, 'Condividi') : null),
          h('span', { class: 'am-tit' }, 'Aggiungi un amico'),
          h('div', { class: 'am-riga' }, cifre, h('button', { class: 'btn tiny primary', type: 'button', onclick: aggiungi }, 'Aggiungi')),
          stato,
          nascosto,
        ),
        h('section', { class: 'am-destra' }, schede, lista),
      ),
    ),
  );

  const tasto = (t: string, f: () => void, cls = '') => h('button', { class: `btn tiny ${cls}`, type: 'button', onclick: () => (play('tap'), f(), refresh()) }, t);
  const riga = (o: { codice: string; nome: string; eroe?: string; skin?: string; sotto: string; on?: boolean; off?: boolean }, ...azioni: (HTMLElement | null)[]) =>
    h(
      'div',
      { class: `am-uno${o.off ? ' off' : ''}` },
      h('div', { class: 'am-volto' }, volto(o.eroe, o.skin), o.on === undefined ? null : h('i', { class: o.on ? 'on' : '' })),
      h('div', { class: 'am-chi' }, h('b', null, o.nome || `Codice ${o.codice}`), h('small', null, o.sotto)),
      h('div', { class: 'am-azioni' }, ...azioni),
    );

  const righeAmici = () => {
    const l = am.r.lista.map((a) => ({ a, p: am.online(a.codice) }));
    l.sort((x, y) => Number(!!y.p) - Number(!!x.p) || (y.a.visto ?? 0) - (x.a.visto ?? 0));
    if (!l.length) return [h('p', { class: 'am-vuoto' }, 'Ancora nessun amico. Dai il tuo codice a chi vuoi, oppure scrivi il suo qui a sinistra.')];
    return l.map(({ a, p }) => {
      const base = { codice: a.codice, nome: p?.nome ?? a.nome, eroe: p?.eroe ?? a.eroe, skin: p?.skin ?? a.skin };
      if (aperto === a.codice)
        return riga(
          { ...base, on: !!p, sotto: a.attesa ? 'richiesta mandata' : `codice ${a.codice}` },
          tasto('Rimuovi', () => (am.rimuovi(a.codice), (aperto = ''))),
          a.attesa ? null : tasto('Blocca', () => (am.blocca(a.codice), (aperto = ''))),
          tasto('Indietro', () => (aperto = ''), 'ghost'),
        );
      const altro = h('button', { class: 'btn tiny ghost', type: 'button', 'aria-label': 'Altro', onclick: () => (play('tap'), (aperto = a.codice), refresh()) }, '…');
      if (a.attesa) return riga({ ...base, off: true, on: false, sotto: 'in attesa che accetti' }, altro);
      if (!p) return riga({ ...base, off: true, on: false, sotto: vistoTesto(a.visto) }, altro);
      const sotto = `Fama ${p.fama} · ${doveTesto(p)}`;
      if (hooks.insieme() === a.codice) return riga({ ...base, on: true, sotto: hooks.inLobby() ? 'nella lobby con te' : 'state giocando insieme' }, altro);
      if (hooks.invitato() === a.codice) return riga({ ...base, on: true, sotto: 'invito mandato…' }, tasto('Annulla', () => hooks.annulla()));
      const no = hooks.pieno() || p.dove === 'indue';
      return riga(
        { ...base, on: true, sotto },
        no ? null : h('button', { class: 'btn tiny primary', type: 'button', onclick: conNome(() => (hooks.invita(a.codice), refresh())) }, 'Invita'),
        no || p.dove !== 'mondo' ? null : h('button', { class: 'btn tiny', type: 'button', onclick: conNome(() => (hooks.chiedi(a.codice), refresh())) }, 'Raggiungi'),
        altro,
      );
    });
  };

  let impronta = '';
  const refresh = () => {
    const r = am.r;
    if (scheda === 'bloccati' && !r.bloccati.length) scheda = 'amici';
    codice.textContent = r.codice || '····';
    const st = messaggio || (r.nascosto ? 'Risulti offline: nessuno ti vede né ti invita.' : RETE[am.rete]);
    if (stato.textContent !== st) stato.textContent = st;
    const tn = r.nascosto ? 'Torna visibile' : 'Non disturbare';
    if (nascosto.textContent !== tn) nascosto.textContent = tn;
    // si ridisegna solo se è cambiato qualcosa: così un tocco non cade su un tasto appena sostituito
    const on = r.lista.filter((a) => am.online(a.codice));
    const f = JSON.stringify([scheda, aperto, r.lista.map((a) => [a.codice, a.nome, a.attesa, am.online(a.codice), vistoTesto(a.visto)]), r.richieste, r.bloccati, hooks.insieme(), hooks.inLobby(), hooks.invitato(), hooks.pieno()]);
    if (f === impronta) return;
    impronta = f;
    const sc = (id: typeof scheda, t: string) => h('button', { class: `btn tiny${scheda === id ? ' acceso' : ' ghost'}`, type: 'button', onclick: () => (play('tap'), (scheda = id), refresh()) }, t);
    schede.replaceChildren(sc('amici', `Amici · ${on.length} online`), sc('richieste', r.richieste.length ? `Richieste (${r.richieste.length})` : 'Richieste'), ...(r.bloccati.length ? [sc('bloccati', 'Bloccati')] : []));
    const y = lista.scrollTop;
    if (scheda === 'amici') lista.replaceChildren(...righeAmici());
    else if (scheda === 'richieste')
      lista.replaceChildren(
        ...(r.richieste.length
          ? r.richieste.map((q) =>
              riga(
                { codice: q.codice, nome: q.nome, eroe: q.eroe, skin: q.skin, sotto: `Fama ${q.fama} · codice ${q.codice}` },
                h('button', { class: 'btn tiny primary', type: 'button', onclick: conNome(() => (am.accetta(q.codice), (scheda = 'amici'), refresh())) }, 'Accetta'),
                tasto('Rifiuta', () => am.rifiuta(q.codice)),
                tasto('Blocca', () => am.blocca(q.codice), 'ghost'),
              ),
            )
          : [h('p', { class: 'am-vuoto' }, 'Nessuna richiesta in arrivo.')]),
      );
    else lista.replaceChildren(...r.bloccati.map((b) => riga({ codice: b.codice, nome: b.nome, sotto: 'non può scriverti né invitarti' }, tasto('Sblocca', () => am.sblocca(b.codice)))));
    lista.scrollTop = y;
  };
  refresh();
  const giro = setInterval(refresh, 1000);
  root.append(box);
  document.addEventListener('keydown', onKey);
  return { close, refresh };
}

/** Striscia piccola con una domanda; se non si risponde sparisce da sola (vale come "non ora"). */
export function avvisoAmici(testo: string, si: { t: string; f(): void }, no: { t: string; f(): void }, secs = 25): { via(): void } {
  document.querySelector('.am-avviso')?.remove();
  const via = () => {
    clearTimeout(t);
    el.remove();
  };
  const tasto = (o: { t: string; f(): void }, cls: string) => h('button', { class: `btn tiny ${cls}`, type: 'button', onclick: () => (play('tap'), via(), o.f()) }, o.t);
  const el = h('div', { class: 'am-avviso', role: 'alertdialog', 'aria-label': testo }, h('span', null, testo), tasto(si, 'primary'), tasto(no, 'ghost'));
  const t = setTimeout(() => {
    if (el.isConnected) (via(), no.f());
  }, secs * 1000);
  document.body.append(el);
  play('arrivo');
  return { via };
}
