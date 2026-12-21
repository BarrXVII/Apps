import './style.css';
import { NEGOZIO, OFFERTE, FAQ, ATTIVITA } from './config.js';
import { oreRisparmiateAlMese, valoreTempo, euro, MODELLI, componiPrompt } from './calcolo.js';

const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => document.querySelectorAll(sel);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

function avviso(testo) {
  const el = $('[data-avviso]');
  el.textContent = testo;
  el.classList.add('visibile');
  clearTimeout(avviso.t);
  avviso.t = setTimeout(() => el.classList.remove('visibile'), 2200);
}

// Garanzia e prezzo minimo
$$('[data-garanzia]').forEach((el) => (el.textContent = NEGOZIO.garanziaGiorni));
$('[data-cta-fissa]').textContent = `Prendi il kit · da ${euro(Math.min(...OFFERTE.map((o) => o.prezzo)))}`;

// Generatore di prompt
let modello = MODELLI[0];
const valori = {};

function disegnaModelli() {
  $('[data-modelli]').innerHTML = MODELLI.map(
    (m) => `<button type="button" role="tab" aria-selected="${m === modello}" data-id="${m.id}">${esc(m.nome)}</button>`,
  ).join('');
  $('[data-campi]').innerHTML = modello.campi
    .map(
      ([id, etichetta, esempio]) =>
        `<label>${esc(etichetta)}<input name="${id}" value="${esc(valori[id] ?? '')}" placeholder="es. ${esc(esempio)}" /></label>`,
    )
    .join('');
  aggiornaPrompt();
}

function aggiornaPrompt() {
  $('[data-prompt]').textContent = componiPrompt(modello, valori);
}

$('[data-modelli]').addEventListener('click', (e) => {
  const b = e.target.closest('button[data-id]');
  if (!b) return;
  modello = MODELLI.find((m) => m.id === b.dataset.id);
  disegnaModelli();
});
$('[data-campi]').addEventListener('input', (e) => {
  valori[e.target.name] = e.target.value;
  aggiornaPrompt();
});
$('[data-campi]').addEventListener('submit', (e) => e.preventDefault());
$('[data-copia]').addEventListener('click', async () => {
  const testo = $('[data-prompt]').textContent;
  try {
    await navigator.clipboard.writeText(testo);
  } catch {
    const t = document.createElement('textarea');
    t.value = testo;
    document.body.append(t);
    t.select();
    document.execCommand('copy');
    t.remove();
  }
  avviso('Prompt copiato! Incollalo in ChatGPT, Claude o Gemini.');
});
disegnaModelli();

// Calcolatore
const ore = Object.fromEntries(ATTIVITA.map((a) => [a.id, a.ore]));
$('[data-cursori]').innerHTML = ATTIVITA.map(
  (a) => `<label class="cursore"><span class="cursore-testa"><span>${esc(a.nome)}</span><output data-out="${a.id}">${a.ore} h</output></span>
    <input type="range" min="0" max="15" step="1" value="${a.ore}" name="${a.id}" /></label>`,
).join('');

function aggiornaCalcolo() {
  const oreMese = oreRisparmiateAlMese(ore, ATTIVITA);
  $('[data-ore]').textContent = oreMese.toLocaleString('it-IT');
  $('[data-valore]').textContent = euro(valoreTempo(oreMese, $('[data-tariffa]').value));
}
$('[data-cursori]').addEventListener('input', (e) => {
  ore[e.target.name] = Number(e.target.value);
  $(`[data-out="${e.target.name}"]`).textContent = `${e.target.value} h`;
  aggiornaCalcolo();
});
$('[data-tariffa]').addEventListener('input', aggiornaCalcolo);
aggiornaCalcolo();

// Offerte
$('[data-offerte]').innerHTML = OFFERTE.map((o) => {
  const pronto = /^https:\/\//.test(o.checkout);
  return `<article class="offerta${o.consigliata ? ' consigliata' : ''}">
    ${o.consigliata ? '<p class="nastro">Il più scelto</p>' : ''}
    <h3>${esc(o.nome)}</h3>
    <p class="per-chi">${esc(o.perChi)}</p>
    <p class="prezzo">${euro(o.prezzo)}</p>
    <ul>${o.include.map((i) => `<li>${esc(i)}</li>`).join('')}</ul>
    ${
      pronto
        ? `<a class="btn ${o.consigliata ? 'btn-primario' : 'btn-secondario'}" href="${esc(o.checkout)}" rel="noopener">Acquista ${esc(o.nome)}</a>`
        : `<button class="btn btn-spento" type="button" disabled>In arrivo</button>`
    }
  </article>`;
}).join('');

// FAQ
$('[data-faq]').innerHTML = FAQ.map(
  ([d, r]) => `<details><summary>${esc(d)}</summary><p>${esc(r).replace('i giorni della garanzia', `${NEGOZIO.garanziaGiorni} giorni`)}</p></details>`,
).join('');

// Piede
const social = [
  NEGOZIO.tiktok && `<a href="${esc(NEGOZIO.tiktok)}" rel="noopener">TikTok</a>`,
  NEGOZIO.instagram && `<a href="${esc(NEGOZIO.instagram)}" rel="noopener">Instagram</a>`,
  NEGOZIO.email && `<a href="mailto:${esc(NEGOZIO.email)}">${esc(NEGOZIO.email)}</a>`,
].filter(Boolean);
$('[data-piede]').innerHTML = `
  <p class="logo">⚡ ${esc(NEGOZIO.nome)}</p>
  ${social.length ? `<p class="link-social">${social.join(' · ')}</p>` : ''}
  <p>${NEGOZIO.titolare ? esc(NEGOZIO.titolare) : ''}${NEGOZIO.partitaIva ? ` · P.IVA ${esc(NEGOZIO.partitaIva)}` : ''}</p>
  <p class="piccolo">ChatGPT, Claude, Gemini e Copilot sono marchi dei rispettivi proprietari. Scorciatoia non è affiliato a nessuno di loro.</p>`;

// Pulsante fisso: sparisce quando i prezzi sono sullo schermo
const cta = $('[data-cta-fissa]');
const visibili = new Set();
const osserva = new IntersectionObserver((voci) => {
  for (const v of voci) v.isIntersecting ? visibili.add(v.target) : visibili.delete(v.target);
  cta.classList.toggle('nascosta', visibili.size > 0);
});
osserva.observe($('.eroe'));
osserva.observe($('#prezzi'));
