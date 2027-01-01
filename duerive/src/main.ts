import { prontoSnello } from './snello';
import { accendiVibra, vibra } from './vibra';
import './stile.css';
import { CARTE, ELENCO, EROI, LIVELLO_MAX, NOMI_TORRI, POSTI, forza, type IdCarta, type IdEroe, type IdTorre } from './carte';
import { Avversario, TESTE, type Difficolta, type Testa } from './ia';
import { ARIA } from './arena';
import { Duello, VERSIONE, type Comando, type Via } from './duello';
import { ospita, pulito, raggiungi, type Busta, type Linea, type Stanza } from './filo';
import { ISOLE } from './isole';
import { IC } from './icone';
import { aperta, apri, carica, costoSalita, ho, livelloIsola, livelloMedio, livelloNemico, mettiBaule, mie, premio, prossima, sali, salva, vintaIsola, type Baule, type Dono } from './salva';
import { DURATA, N_TORRI, PASSO, Partita, SUPPLEMENTARI, type Campo, type Evento, type Schieramento } from './sim';
import { Suoni } from './suono';
import { Vista } from './vista';

const $ = <T extends HTMLElement = HTMLElement>(q: string, d: ParentNode = document) => d.querySelector(q) as T;
const dati = carica(), suoni = new Suoni(), tela = $<HTMLCanvasElement>('#campo'), elGioco = $('#gioco'), elCasa = $('#casa'), velo = $('#velo');
const applicaSuoni = () => { suoni.musica = dati.musica ? 0.7 : 0; suoni.effetti = dati.suoni ? 0.9 : 0; suoni.volumi(); };
applicaSuoni();
const vista = new Vista(tela, suoni, dati.grafica === 'bassa');
vista.scosse = dati.scosse; accendiVibra(dati.vibra);
vista.sente((q) => stato === 'partita' && vibra(q));
let disegni: Record<string, string> = {}, capitani: Record<string, string> = {};
type Stato = 'casa' | 'partita' | 'pausa' | 'fine';
let stato: Stato = 'casa', scheda: 'isole' | 'battaglia' | 'mazzo' | 'eroi' = 'isole', partita: Partita | undefined, nemico: Avversario | undefined, resto = 0, scambia: IdCarta | undefined;

const carta = (id: IdCarta, cl = '', extra = '') => `<button class="carta ${cl}" data-carta="${id}" data-t="${CARTE[id].tipo}" aria-label="${CARTE[id].nome}, costa ${CARTE[id].costo}"><img src="${disegni[id]}" alt=""><span class="c">${IC.goccia}${CARTE[id].costo}</span>${extra}</button>`;

// ================= casa =================

const SPIEGA: Record<Difficolta, string> = { facile: 'Avversario distratto. Per imparare le carte.', medio: 'Si difende bene e pensa prima di giocare.', difficile: 'Prova ogni mossa e non perdona gli sprechi.' };
function casa() {
  stato = 'casa'; partita = nemico = undefined; elGioco.hidden = true; elCasa.hidden = false; velo.hidden = true;
  if (!vista.casa) { vista.nuova(new Partita({ mazzo: dati.mazzo, eroe: dati.eroe }, { mazzo: dati.mazzo, eroe: 'vesper' }, 1, 'marea')); vista.mostraCasa('capitano'); }
  suoni.suonaBrano('casa'); mostraScheda();
}
function mostraScheda() {
  const nb = dati.bauli.length, cima = `<div class="cima"><div class="soldi">${IC.moneta}<span>${dati.monete}</span></div>${nb ? `<button class="soldi forziere" data-fa="baule" aria-label="Bauli da aprire: ${nb}">${IC.baule}<span>${nb}</span></button>` : ''}<button class="tondo" data-fa="impostazioni" aria-label="Impostazioni">${IC.ruota}</button></div>`;
  const schede = `<nav class="schede">${([['isole', 'isola', 'Isole'], ['battaglia', 'spade', 'Battaglia'], ['mazzo', 'carte', 'Mazzo'], ['eroi', 'eroe', 'Eroi']] as const).map(([k, i, n]) => `<button data-scheda="${k}" ${scheda === k ? 'aria-current="page"' : ''}>${IC[i]}${n}</button>`).join('')}</nav>`;
  // ti accoglie il capitano; fra gli eroi si vede quello scelto
  const chi = scheda === 'eroi' ? dati.eroe : 'capitano'; if (vista.casa && vista.casa.id !== chi) vista.mostraCasa(chi);
  let corpo = ''; elCasa.classList.toggle('mare', scheda === 'isole');
  if (scheda === 'isole') {
    const q = prossima(dati), tot = dati.stelle.reduce((a, b) => a + b, 0), P = ISOLE.map((i) => [i.x, i.y]), via = P.slice(1).map(([x, y], i) => { const [a, b] = P[i]; return `<path class="${dati.stelle[i] ? 'fatta' : ''}" d="M${a} ${b}C${a + (x - a) * 0.15} ${b - 9} ${x - (x - a) * 0.15} ${y + 9} ${x} ${y}"/>`; }).join('');
    corpo = `${cima}<div class="mappa"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${via}</svg>${ISOLE.map((s, i) => { const ap = aperta(dati, i), st = dati.stelle[i]; return `<button class="isola ${s.campo} ${ap ? '' : 'chiusa'} ${i === q && ap ? 'ora' : ''}" style="left:${s.x}%;top:${s.y}%" data-isola="${i}" ${ap ? '' : 'disabled'} aria-label="${s.nome}, ${s.capitano}${ap ? `, ${st} stelle su 3` : ', chiusa'}"><span class="terra"><img src="${capitani[s.figura + '1']}" alt="">${ap ? '' : IC.chiuso}</span><span class="nome">${s.nome}</span><span class="st">${[0, 1, 2].map((k) => IC.stella.replace('<svg', `<svg class="${k < st ? 'si' : ''}"`)).join('')}</span></button>`; }).join('')}<div class="totale">${IC.stella}<b>${tot}</b> su ${ISOLE.length * 3}</div></div>${schede}`;
  }
  if (scheda === 'battaglia') corpo = `<div>${cima}<h1 class="logo bordo"><span>Due</span> <em>Rive</em></h1></div><div><div class="pannello"><div class="scelte" role="group" aria-label="Difficoltà">${(['facile', 'medio', 'difficile'] as const).map((d) => `<button data-dif="${d}" aria-pressed="${dati.difficolta === d}">${d[0].toUpperCase() + d.slice(1)}</button>`).join('')}</div><p class="spiega">${SPIEGA[dati.difficolta]}</p><button class="grosso" data-fa="gioca">Battaglia</button><button class="grosso piano" data-fa="amico">${IC.due} Sfida un amico</button></div>${schede}</div>`;
  if (scheda === 'mazzo') {
    const liv = (id: IdCarta) => `<span class="l">Liv. ${dati.livelli[id]}</span>`, puoi = (id: IdCarta) => (dati.livelli[id] < LIVELLO_MAX && dati.monete >= costoSalita(dati, id) ? 'puoi' : ''), medio = dati.mazzo.reduce((a, i) => a + CARTE[i].costo, 0) / 8;
    corpo = `${cima}<div class="pannello pieno"><div class="titolo"><h2>${scambia ? 'Chi esce?' : 'Il tuo mazzo'}</h2><p>${scambia ? `Entra ${CARTE[scambia].nome}` : `Costo medio ${medio.toFixed(1).replace('.', ',')}`}</p></div><div class="griglia">${dati.mazzo.map((i) => carta(i, `${puoi(i)} ${scambia ? 'bersaglio' : ''}`, liv(i))).join('')}</div>
      <div class="titolo" style="padding-top:18px;padding-bottom:0"><h2>In riserva</h2>${scambia ? '<button data-fa="annulla">Annulla</button>' : ''}</div><div class="scorre"><div class="griglia">${mie(dati).filter((i) => !dati.mazzo.includes(i)).map((i) => carta(i, puoi(i), liv(i))).join('')}${scambia ? '' : ELENCO.filter((i) => !ho(dati, i)).map((i) => carta(i, 'manca-lei', `<span class="l">${IC.chiuso}Da vincere</span>`)).join('')}</div></div></div>${schede}`;
  }
  if (scheda === 'eroi') {
    const e = EROI[dati.eroe], l = dati.eroi[dati.eroe], c = costoSalita(dati, dati.eroe);
    corpo = `<div>${cima}</div><div><div class="pannello"><div class="eroi">${(Object.keys(EROI) as IdEroe[]).map((k) => `<button data-eroe="${k}" aria-pressed="${dati.eroe === k}">${EROI[k].nome}<small>${EROI[k].titolo}, liv. ${dati.eroi[k]}</small></button>`).join('')}</div><div class="infoeroe"><p class="chi">${e.chi}</p><p>${e.testo}</p><p><b>${e.suprema}.</b> ${e.testoSuprema}</p></div>${l < LIVELLO_MAX ? `<button class="grosso" data-fa="saliEroe" ${dati.monete < c ? 'disabled' : ''}>Potenzia ${IC.moneta} ${c}</button>` : '<button class="grosso piano" disabled>Livello massimo</button>'}</div>${schede}</div>`;
  }
  elCasa.innerHTML = corpo;
}
function dettaglio(id: IdCarta) {
  const c = CARTE[id], l = dati.livelli[id], k = forza(l), su = forza(l + 1), max = l >= LIVELLO_MAX, costo = costoSalita(dati, id), n: string[] = [];
  const cresce = (t: string, v: number) => n.push(`<div><span>${t}</span><b>${Math.round(v * k)}${max ? '' : ` <em>+${Math.round(v * su) - Math.round(v * k)}</em>`}</b></div>`), fisso = (t: string, v: string) => n.push(`<div><span>${t}</span><b>${v}</b></div>`), num = (v: number) => String(Math.round(v * 10) / 10).replace('.', ',');
  if (c.corpo) { cresce('Vita', c.corpo.hp); if (c.corpo.danno) { cresce('Danno', c.corpo.danno); fisso('Colpo ogni', num(c.corpo.cadenza) + ' s'); fisso('Portata', c.corpo.gittata > 2 ? num(c.corpo.gittata) : 'Vicino'); fisso('Colpisce', { terra: 'Terra', tutti: 'Terra e cielo', edifici: 'Difese' }[c.corpo.bersagli]); } if (c.corpo.velocita) fisso('Passo', c.corpo.velocita > 1.9 ? 'Veloce' : c.corpo.velocita < 1.1 ? 'Lento' : 'Normale'); if (c.durata) fisso('Dura', c.durata + ' s'); }
  if (c.magia) { cresce('Danno', c.magia.danno); fisso('Raggio', num(c.magia.raggio)); if (c.magia.gelo) fisso('Congela', c.magia.gelo + ' s'); if (c.magia.corre) fisso('Percorre', c.magia.corre + ' m'); } if (c.corpo?.cura) { cresce('Cura', c.corpo.cura.quanto); fisso('Ogni', num(c.corpo.cura.ogni) + ' s'); } if (c.ritmo) fisso('Raggio', num(c.ritmo));
  const dentro = dati.mazzo.includes(id), mia = ho(dati, id), chi = ISOLE.find((i) => i.premio === id);
  finestra(`<div class="foglio" role="dialog" aria-label="${c.nome}"><div class="testa">${carta(id, '', mia ? `<span class="l">Liv. ${l}</span>` : '')}<div><h2>${c.nome}</h2><p class="chi">${c.chi}</p><p>${c.testo}</p></div></div><div class="numeri">${n.join('')}</div>${!mia ? `<p class="spiega">La vinci battendo ${chi?.capitano ?? 'un capitano'} a ${chi?.nome ?? ''}, oppure la trovi in un baule d’oro.</p>` : max ? '' : `<button class="grosso" data-sali="${id}" ${dati.monete < costo ? 'disabled' : ''}>Potenzia ${IC.moneta} ${costo}</button>`}${dentro || !mia ? '' : `<button class="grosso piano" data-usa="${id}">Metti nel mazzo</button>`}<button class="grosso piano" data-fa="chiudi">Chiudi</button></div>`);
}
function finestra(h: string) { velo.innerHTML = h; velo.hidden = false; }
const levetta = (k: 'musica' | 'suoni' | 'scosse' | 'vibra', n: string) => `<button class="riga" role="switch" aria-checked="${dati[k]}" data-lev="${k}">${n}<i></i></button>`;
const opzioni = () => levetta('musica', 'Musica') + levetta('suoni', 'Suoni') + levetta('scosse', 'Scosse dello schermo') + levetta('vibra', 'Vibrazione') + `<button class="riga" data-fa="grafica">Grafica<strong>${{ auto: 'Automatica', alta: 'Alta', bassa: 'Leggera' }[dati.grafica]}</strong></button>`;
const impostazioni = () => finestra(`<div class="foglio" role="dialog" aria-label="Impostazioni"><h2>Impostazioni</h2>${opzioni()}<p class="spiega">Vinte ${dati.vinte}, perse ${dati.perse}, pari ${dati.pari}</p><button class="grosso piano" data-fa="guida">Rifai la guida</button><button class="grosso piano" data-fa="chiudi">Chiudi</button></div>`);
const pausa = () => { stato = 'pausa'; annullaPresa(); finestra(`<div class="foglio" role="dialog" aria-label="Pausa"><h2>Pausa</h2>${opzioni()}<div style="height:8px"></div><button class="grosso" data-fa="riprendi">Riprendi</button><button class="grosso piano" data-fa="abbandona">Abbandona</button></div>`); };

// ================= viaggio e bauli =================

function mostraIsola(n: number) {
  const I = ISOLE[n], st = dati.stelle[n], p = I.premio;
  finestra(`<div class="foglio capo" role="dialog" aria-label="${I.nome}"><div class="testa"><div class="volto ${I.campo === 'isola' ? '' : I.campo}"><img src="${capitani[I.figura + '1']}" alt=""></div><div><h2>${I.capitano}</h2><p class="dove">${I.nome}, ${ARIA[I.campo].nome.toLowerCase()}</p><p>${I.motto}</p></div></div><div class="mazzetto">${I.mazzo.map((i) => `<img src="${disegni[i]}" alt="${CARTE[i].nome}">`).join('')}</div><div class="posta">${p && !st ? `<img src="${disegni[p]}" alt=""><p>${ho(dati, p) ? 'Se vinci: 200 monete e un baule' : `Se vinci: <b>${CARTE[p].nome}</b> e un baule`}</p>` : `<p>${st ? `Stelle ${st} su 3. Ogni stella nuova vale 20 monete` : 'Se vinci: 500 monete e un baule'}</p>`}</div><button class="grosso" data-salpa="${n}">Salpa</button><button class="grosso piano" data-fa="chiudi">Chiudi</button></div>`);
}
const NOMI_B: Record<Baule, string> = { legno: 'Baule di legno', ferro: 'Baule di ferro', oro: 'Baule d’oro' };
let bauli: Record<string, string>[] = [];
function mostraBaule() {
  const b = dati.bauli[0]; if (!b) { casa(); return; } if (stato === 'fine') casa();
  const k = 'baule' + ['legno', 'ferro', 'oro'].indexOf(b); if (!bauli.length) { const l = ['baule0', 'baule1', 'baule2'] as const; bauli = [vista.ritratti([...l]), vista.ritratti([...l], 0, true)]; vista.misura(innerWidth, innerHeight); }
  finestra(`<div class="bottino ${b}" role="dialog" aria-label="${NOMI_B[b]}"><h1 class="bordo">${NOMI_B[b]}</h1><button class="cassa" data-fa="apri" aria-label="Apri"><span class="raggi"></span><img class="ch" src="${bauli[0][k]}" alt=""><img class="ap" src="${bauli[1][k]}" alt=""></button><div class="doni"></div><p class="invito">Toccalo per aprirlo</p></div>`);
}
function apriBaule() {
  const B = $('.bottino', velo); if (!B || B.classList.contains('scuote') || B.classList.contains('aperto')) return; B.classList.add('scuote'); suoni.suona('crepa'); vibra('medio');
  setTimeout(() => { if (!B.isConnected) return; const r = apri(dati); if (!r) { casa(); return; } salva(dati); B.classList.remove('scuote'); B.classList.add('aperto'); suoni.suona('baule'); vibra('suprema');
    // stelle e monete che schizzano fuori e ricadono
    const C = $('.cassa', B); for (let i = 0; i < 26; i++) { const s = document.createElement('i'); s.className = 'schizzo'; s.innerHTML = i % 3 ? IC.moneta : IC.stella; C.append(s); const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.2, v = 110 + Math.random() * 150, x = Math.cos(a) * v, y = Math.sin(a) * v, g = Math.random() * 540 - 270; s.animate([{ transform: 'translate(-50%,-50%) scale(.3)', opacity: 1 }, { transform: `translate(calc(-50% + ${x * 0.8}px), calc(-50% + ${y}px)) scale(1) rotate(${g}deg)`, opacity: 1, offset: 0.45, easing: 'cubic-bezier(.5,0,.9,.6)' }, { transform: `translate(calc(-50% + ${x * 1.25}px), calc(-50% + ${y * 0.1 + 190}px)) scale(.7) rotate(${g * 2}deg)`, opacity: 0 }], { duration: 900 + Math.random() * 500, easing: 'cubic-bezier(.1,.8,.4,1)' }).onfinish = () => s.remove(); }
    const dono = (d: Dono, i: number) => `<div class="dono" style="animation-delay:${0.25 + i * 0.28}s">${d.t === 'monete' ? `<span class="mucchio">${IC.moneta}</span><p><b>+${d.n}</b>monete</p>` : `${carta(d.id, '', `<span class="l">Liv. ${dati.livelli[d.id]}</span>`)}<p><b>${CARTE[d.id].nome}</b>${d.t === 'nuova' ? 'carta nuova!' : 'sale di livello'}</p>`}</div>`;
    $('.doni', B).innerHTML = r.doni.map(dono).join(''); $('.invito', B).outerHTML = `<button class="grosso" data-fa="${dati.bauli.length ? 'baule' : 'casa'}">${dati.bauli.length ? 'Apri il prossimo' : 'Bene'}</button>`; mostraScheda();
  }, 620);
}

// ================= in due =================

let linea: Linea | undefined, camera: Stanza | undefined, ospite = false, suo: { mazzo: IdCarta[]; eroe: IdEroe } | undefined, ancora = [false, false], fermo = 0;
function chiudiFilo() { linea?.chiudi(); camera?.chiudi(); linea = undefined; camera = undefined; duello = undefined; suo = undefined; ancora = [false, false]; }
const foglioAmico = (h: string) => finestra(`<div class="foglio amico" role="dialog" aria-label="Sfida un amico"><h2>Sfida un amico</h2>${h}</div>`);
function stanza(errore = '') { chiudiFilo(); foglioAmico(`<p class="spiega">Uno crea la partita e manda il codice, l’altro lo scrive qui. Le carte valgono tutte livello 1: conta solo come giocate.</p>${errore ? `<p class="errore" role="alert">${errore}</p>` : ''}<button class="grosso" data-fa="crea">Crea partita</button><div class="codice"><input id="codice" maxlength="5" placeholder="CODICE" aria-label="Codice dell’amico" autocomplete="off" autocapitalize="characters" spellcheck="false"><button class="grosso piano" data-fa="entra">Entra</button></div><button class="grosso piano" data-fa="molla">Chiudi</button>`); }
const aspetto = (t: string) => foglioAmico(`<p class="spiega">${t}</p><div class="gira"></div><button class="grosso piano" data-fa="molla">Annulla</button>`);
async function crea() {
  aspetto('Preparo la stanza…'); ospite = false;
  try { const c = await ospita('', (l) => { aggancia2(l); }); if (!$('.amico', velo) || velo.hidden) { c.chiudi(); return; } camera = c; foglioAmico(`<p class="spiega">Manda questo codice al tuo amico. La partita parte appena entra.</p><div class="grande">${c.codice}</div><button class="grosso piano" data-fa="copia">Copia il codice</button><button class="grosso piano" data-fa="molla">Annulla</button>`); }
  catch (e) { stanza((e as Error).message); }
}
async function entra() {
  const c = pulito($<HTMLInputElement>('#codice', velo).value); if (c.length !== 5) { suoni.suona('no'); stanza('Il codice ha 5 lettere'); return; } aspetto('Cerco la partita…'); ospite = true;
  try { const l = await raggiungi(c); if (!$('.amico', velo) || velo.hidden) { l.chiudi(); return; } aggancia2(l); } catch (e) { stanza((e as Error).message); }
}
/** il filo è su: ci si presenta, poi chi ospita decide campo e seme */
function aggancia2(l: Linea) {
  linea = l; suo = undefined; ancora = [false, false];
  l.suBusta = (b: Busta) => {
    if (b.t === 'pieno') { stanza('In quella stanza ci sono già due giocatori'); return; }
    if (b.t === 'ciao') {
      if (b.v !== VERSIONE) { l.manda({ t: 'vecchio' }); stanza('Avete due versioni diverse del gioco: chiudete e riaprite la pagina, tutti e due'); return; }
      const m = b.mazzo as IdCarta[]; if (!Array.isArray(m) || new Set(m).size !== 8 || m.some((i) => !(i in CARTE)) || !((b.eroe as string) in EROI)) return; const primo = !suo; suo = { mazzo: m, eroe: b.eroe as IdEroe }; if (primo && !ospite && !duello) lancia();
    } else if (b.t === 'vecchio') stanza('Avete due versioni diverse del gioco: chiudete e riaprite la pagina, tutti e due');
    else if (b.t === 'via' && ospite) duella(b.d as Via);
    else if (b.t === 'ancora') { ancora[1] = true; riparti(); }
    else duello?.ricevi(b);
  };
  l.suStato = (s) => {
    if (s === 'su') { saluta(); duello?.ripeti(); } if (s === 'cade') fermo = Math.max(fermo, 1);
    if (s === 'fine' && linea === l) { linea = undefined; if (stato === 'partita' && duello && partita?.fase !== 'finita') { chiudiFilo(); casa(); finestra('<div class="foglio" role="dialog" aria-label="Partita finita"><h2>L’amico è uscito</h2><p class="spiega">La partita finisce qui. Potete rifarne una con un codice nuovo.</p><button class="grosso" data-fa="chiudi">Va bene</button></div>'); } else { const b = $('[data-fa=rivincita]', velo); if (b) { b.setAttribute('disabled', ''); b.textContent = 'L’amico è uscito'; } } }
  };
  if (l.aperta) saluta();
}
const saluta = () => linea?.manda({ t: 'ciao', v: VERSIONE, mazzo: dati.mazzo, eroe: dati.eroe });
function lancia() { const d: Via = { seme: Math.floor(Math.random() * 1e9), campo: (['isola', 'notte', 'neve', 'marea'] as Campo[])[Math.floor(Math.random() * 4)], a: { mazzo: dati.mazzo, eroe: dati.eroe }, b: suo! }; linea?.manda({ t: 'via', d }); duella(d); }
function duella(d: Via) { ancora = [false, false]; sfida = { t: 'amico' }; duello = new Duello(linea!, ospite ? 1 : 0, d); monta(duello.vista); avvisa('Si combatte!', 'oro', 1.3); }
function riparti() { if (ancora[0] && ancora[1] && !ospite) lancia(); }
const opzioniDuello = () => finestra(`<div class="foglio" role="dialog" aria-label="Opzioni"><h2>Opzioni</h2><p class="spiega">La partita con l’amico continua</p>${opzioni()}<div style="height:8px"></div><button class="grosso" data-fa="continua">Torna in campo</button><button class="grosso piano" data-fa="abbandona">Abbandona</button></div>`);

// ================= partita =================

const ALTE = { coffa: 6.6, zattera: 3.1, polena: 4.2, galeone: 7.4 } as Record<string, number>;
let torri: { el: HTMLElement; id: number; hp: number; x: number; z: number; alto: number; w: number }[] = [], ultimoMano = '', ultimaE = -1, eraCarica = false;
const avvisi: { t: string; cl: string; d: number }[] = []; let avvisoFino = 0;
function avvisa(t: string, cl = '', d = 1.7, subito = false) { if (subito) { avvisi.length = 0; avvisoFino = 0; } avvisi.push({ t, cl, d }); }

/** che partita è: un'isola del viaggio, una libera, la guida, o una con un amico */
let sfida: { t: 'isola'; n: number } | { t: 'libera' } | { t: 'guida' } | { t: 'amico' } = { t: 'libera' }, duello: Duello | undefined;
const mio = (): Schieramento => ({ mazzo: dati.mazzo, livelli: dati.livelli, eroe: dati.eroe, livEroe: dati.eroi[dati.eroe], livTorri: livelloMedio(dati) });
/** tutti i comandi passano da qui: in casa valgono subito, con un amico viaggiano sul filo */
function ordina(c: Comando): boolean {
  const p = partita!; if (duello) {
    if (c.f === 'carta') { const m = p.mani[0], k = CARTE[c.id].costo; if (!m.mano.includes(c.id) || sospesa || m.energia < k || !p.valido(0, c.id, c.x, c.z)) return false; sospesa = { id: c.id, fino: performance.now() + 4000 }; }
    else if (c.f === 'suprema') { if (p.mani[0].carica < 100 || !p.eroe(0) || p.eroe(0)!.nasce > 0) return false; }
    else if (!p.eroe(0) || p.eroe(0)!.nasce > 0) return false;
    duello.ordina(c); return true;
  }
  return c.f === 'carta' ? p.gioca(0, c.id, c.x, c.z) : c.f === 'vai' ? p.comanda(0, c.x, c.z, true) : c.f === 'prendi' ? p.attacca(0, c.chi) : p.suprema(0);
}
/** carta spedita all'amico e non ancora in campo */
let sospesa: { id: IdCarta; fino: number } | undefined;
function inizia() {
  if (!dati.visto && sfida.t !== 'guida') { sfida = { t: 'guida' }; }
  const seme = Math.floor(Math.random() * 1e9);
  if (sfida.t === 'isola') { const n = sfida.n, I = ISOLE[n], l = livelloIsola(dati, n); monta(new Partita(mio(), { mazzo: [...I.mazzo].sort(() => Math.random() - 0.5), livelli: Object.fromEntries(ELENCO.map((i) => [i, l])), eroe: I.eroe, livEroe: l, livTorri: l }, seme, I.campo), I.testa); avvisa(I.capitano, 'male', 1.5); return; }
  if (sfida.t === 'guida') { monta(new Partita(mio(), { mazzo: ISOLE[0].mazzo, eroe: 'bruna' }, seme), { ...TESTE.facile, ogni: 5, soglia: 7 }); lezione(0); return; }
  const l = livelloNemico(dati), pool = [...ELENCO]; for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
  // il mazzo del computer cambia ogni volta, ma resta giocabile: almeno due carte contro chi vola
  const cielo = pool.filter((i) => CARTE[i].corpo?.bersagli === 'tutti').slice(0, 2), mz = [...cielo, ...pool.filter((i) => !cielo.includes(i))].slice(0, 8);
  monta(new Partita(mio(), { mazzo: mz, livelli: Object.fromEntries(ELENCO.map((i) => [i, l])), eroe: Math.random() < 0.5 ? 'bruna' : 'vesper', livEroe: l, livTorri: l }, seme, (['isola', 'notte', 'neve', 'marea'] as Campo[])[Math.floor(Math.random() * 4)]), TESTE[dati.difficolta]); avvisa('Si combatte!', 'oro', 1.3);
}
/** prepara campo e comandi per una partita già decisa */
function monta(p: Partita, testa?: Testa) {
  partita = p; nemico = testa && new Avversario(p, 1, testa); if (testa) duello = undefined; sospesa = undefined; lez = -1; fermo = 0;
  elCasa.hidden = true; velo.hidden = true; elGioco.hidden = false; resto = 0; ultimoMano = ''; ultimaE = -1; eraCarica = false; avvisi.length = 0; avvisoFino = 0; annullaPresa();
  elGioco.innerHTML = `<div class="torri"></div><div class="numeri-danno"></div><button class="allarme" data-fa="corri" hidden></button><div class="avviso bordo" role="status"></div><div class="lezione" role="status" hidden></div><div class="dito" hidden>${IC.dito}</div><div class="aspetta" hidden>In attesa dell’amico…</div>
    <div class="alto"><div class="sin"><button class="tondo" data-fa="${duello ? 'esci' : 'pausa'}" aria-label="${duello ? 'Opzioni' : 'Pausa'}">${duello ? IC.ruota : IC.pausa}</button><button class="tondo" data-fa="mappa" aria-label="Vedi tutta la mappa">${IC.mappa}</button></div><div class="tempo">3:00</div><div class="corone"><span class="m">${IC.nave}<b>0</b></span><span class="s">${IC.nave}<b>0</b></span></div></div>
    <div class="basso"><button class="eroe" data-fa="suprema" aria-label="Suprema: ${EROI[p.mani[0].eroe].suprema}"><span class="q"></span><img src="${disegni[p.mani[0].eroe]}" alt=""><span class="rit"></span><span class="n">0%</span></button><div class="mano"></div><div class="dopo"></div><div class="energia"><s></s><u></u>${Array.from({ length: 9 }, (_, i) => `<i style="left:${(i + 1) * 10}%"></i>`).join('')}<b>5</b></div></div>`;
  vista.mostraCasa(); vista.nuova(partita); vista.ingr = 1; vista.fuoco = { x: 2.4, z: -17 }; misura(); numeri.clear(); allarme = undefined; toccato = false; introT = 0.9; fineT = 0; rimisura = true; attesa = undefined;
  const T = $('.torri', elGioco);
  torri = partita.corpi.filter((c) => c.genere === 'torre').map((c) => { const el = document.createElement('div'); el.className = `torre ${c.figura} ` + (c.lato ? 's' : 'm'); el.innerHTML = `<b>${c.hp}</b><i><u></u></i>`; T.append(el); return { el, id: c.id, hp: -1, x: c.x, z: c.z, alto: ALTE[c.figura], w: c.figura === 'galeone' ? 92 : 70 }; });
  stato = 'partita'; mettiTorri(); suoni.suonaBrano('campo'); suoni.suona('corno'); vista.peso && dati.grafica === 'auto' && (lento = 0);
}

// ---------- guida della prima partita: si impara facendo, e il nemico aspetta ----------
let lez = -1, lezT = 0, lezScelta: IdCarta | undefined, scorso = false;
const LEZIONI = ['Trascina la carta che brilla sulla tua riva', 'Tocca il campo: il tuo eroe ci va', 'Poca energia? Posala lo stesso: entra da sola', 'Tocca il nemico: l’eroe lo insegue', 'Suprema pronta: tocca il ritratto dell’eroe', 'Scorri il campo col dito per guardare la mappa', 'Affonda il galeone nemico. Buon vento!'];
function lezione(n: number) {
  const p = partita!, el = $('.lezione', elGioco), e = p.eroe(0), m = p.mani[0]; lez = n; lezT = 0; lezScelta = undefined; if (n < 6) suoni.suona(n ? 'pronta' : 'tocco');
  el.hidden = false; el.innerHTML = `<span>${LEZIONI[n]}</span>${n < 6 ? '<button data-fa="salta">Salta</button>' : ''}`; el.animate([{ transform: 'scale(.85)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 220, easing: 'cubic-bezier(.3,1.5,.5,1)' });
  const piu = [...m.mano].filter((i) => CARTE[i].tipo !== 'magia').sort((a, b) => CARTE[a].costo - CARTE[b].costo)[0];
  if (n === 0) { lezScelta = piu; m.energia = 8; } if (n === 2) { lezScelta = piu; toccato = true; vista.vai(0, 14.5, 1); }
  if (n === 3 && e) { p.schiera(1, 'scudiero', Math.max(-6, Math.min(6, e.x + (e.x > 0 ? -3 : 3))), Math.max(4, e.z - 6)); vista.vai(e.x, e.z - 2, 1); } if (n === 4) { m.carica = 100; if (e) { p.schiera(1, 'fungacci', e.x + 1, Math.max(3.5, e.z - 4)); vista.vai(e.x, e.z - 2, 1); } } if (n === 5) scorso = false;
  if (n === 6) { dati.visto = 1; salva(dati); }
  rimisura = true;
}
/** tiene fermo il tempo della partita durante la guida e passa avanti quando il gesto è riuscito */
function giraLezione(dt: number) {
  const D = $('.dito', elGioco); if (lez < 0) { D.hidden = true; return; } const p = partita!, m = p.mani[0]; lezT += dt;
  if (lez < 6) { p.t = 0; if (lez === 2 && !attesa) { const k = CARTE[lezScelta!]?.costo ?? 3; if (!m.mano.includes(lezScelta!)) { lezione(3); return; } m.energia = k - 1.3; } else if (lez < 2) m.energia = Math.max(m.energia, 6); }
  if (lez === 3 && !p.corpi.some((c) => c.lato === 1 && c.genere === 'truppa')) lezione(4); if (lez === 4 && !p.eroe(0)) lezione(5); if (lez === 5 && scorso && lezT > 1.2) lezione(6); if (lez === 6 && lezT > 3.2) { lez = -1; $('.lezione', elGioco).hidden = true; }
  // la manina mostra il gesto
  let a: { x: number; y: number } | undefined, b: { x: number; y: number } | undefined; const q = (s: string) => { const r = $(s, elGioco)?.getBoundingClientRect(); return r && { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }, campo = (x: number, z: number) => vista.suSchermo(x, 0, z), f = vista.fuoco;
  if (presa || lezT < 0.5) { /* sta già facendo */ } else if (lez === 0 || (lez === 2 && !attesa)) { a = q(`.mano [data-carta=${lezScelta}]`); b = campo(f.x + (lez ? -3 : 3), f.z - 2.5); } else if (lez === 1) b = campo(f.x - 3.5, f.z - 4); else if (lez === 3) { const c = p.corpi.find((k) => k.lato === 1 && k.genere === 'truppa'); if (c) b = campo(c.x, c.z); } else if (lez === 4) b = q('.eroe'); else if (lez === 5) { a = campo(f.x, f.z - 3); b = campo(f.x, f.z + 3); }
  D.hidden = !b; if (b) { const t = (lezT % 1.7) / 1.7, k = a ? Math.min(1, Math.max(0, (t - 0.2) / 0.5)) : 1, s = k * k * (3 - 2 * k), x = (a ?? b).x + (b.x - (a ?? b).x) * s, y = (a ?? b).y + (b.y - (a ?? b).y) * s, giu = a ? (t > 0.12 && t < 0.78 ? 0.86 : 1) : 1 - 0.18 * Math.max(0, Math.sin(t * Math.PI * 4)); D.style.transform = `translate(${x - colX - 14}px, ${y - 4}px) scale(${giu})`; D.style.opacity = String(Math.min(1, t * 8, (1 - t) * 6)); }
}
// ---------- scritte sul campo: nessuna finisce sopra un'altra ----------
type Riquadro = { x: number; y: number; w: number; h: number };
let ostacoli: Riquadro[] = [], colX = 0, colW = 390, avvisoR: Riquadro | undefined;
const tocca = (a: Riquadro, b: Riquadro) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
/** posto libero più vicino, salendo o scendendo */
function sistema(q: Riquadro) { const su = vista.margini.su - 10, giu = innerHeight - vista.margini.giu - 4; q.x = Math.max(4, Math.min(colW - q.w - 4, q.x)); q.y = Math.max(su, Math.min(giu - q.h, q.y)); const y0 = q.y; for (const verso of [-1, 1]) { q.y = y0; for (let n = 0; n < 7; n++) { const o = ostacoli.find((k) => tocca(q, k)); if (!o) { if (q.y >= su && q.y + q.h <= giu) { ostacoli.push({ ...q }); return true; } break; } q.y = verso < 0 ? o.y - q.h - 1 : o.y + o.h + 1; } } return false; }
function mettiTorri() {
  ostacoli = []; if (avvisoR && avvisoT < avvisoFino) ostacoli.push(avvisoR); if (lez >= 0) ostacoli.push({ x: 8, y: vista.margini.su - 14, w: colW - 16, h: 74 }); const al = $('.allarme', elGioco); if (al && !al.hidden) ostacoli.push({ x: colW / 2 - 105, y: innerHeight - vista.margini.giu - 56, w: 210, h: 50 });
  for (const t of torri) {
    if (!t.el.isConnected) continue; const p = vista.suSchermo(t.x, t.alto, t.z), q = { x: p.x - colX - t.w / 2, y: p.y - 13, w: t.w, h: 25 }, si = vista.inVista(t.x, t.z, t.z < vista.fuoco.z ? 1 : 0) && p.x > colX - 20 && p.x < colX + colW + 20 && sistema(q);
    t.el.style.visibility = si ? 'visible' : 'hidden'; if (si) t.el.style.transform = `translate(${Math.round(q.x + t.w / 2)}px, ${Math.round(q.y)}px)`;
  }
  mettiNumeri();
}
/** danni: un numero solo per bersaglio, che cresce finché i colpi arrivano */
const numeri = new Map<number, { el: HTMLElement; v: number; t: number; x: number; y: number; z: number; grosso: boolean; w: number }>();
vista.numeri((id, danno, lato, grosso) => {
  if (!lato || stato !== 'partita' || !partita) return; let n = numeri.get(id); const c = partita.corpo(id);
  if (!n) { if (numeri.size > 7 || !c) return; const el = document.createElement('div'); el.append(document.createElement('b')); $('.numeri-danno', elGioco).append(el); n = { el, v: 0, t: 0, x: c.x, y: c.genere === 'torre' ? 1.6 : c.c.vola ? 3.9 : c.c.massa > 5 ? 4.0 : 3.1, z: c.z, grosso: false, w: 40 }; numeri.set(id, n); }
  n.v += danno; n.t = 0; n.grosso ||= grosso || n.v > 260; const s = String(Math.round(n.v)); const nb = n.el.firstElementChild!; nb.textContent = s; n.w = s.length * (n.grosso ? 20 : 15) + 14; n.el.className = n.grosso ? 'g' : ''; nb.getAnimations().forEach((a) => a.cancel()); nb.animate([{ scale: 1.3 }, { scale: 1 }], { duration: 170, easing: 'cubic-bezier(.2,.9,.3,1)' });
});
function mettiNumeri() {
  for (const [id, n] of numeri) {
    const c = partita?.corpo(id); if (c) { n.x = c.x; n.z = c.z; } if (n.t > 0.95) { n.el.remove(); numeri.delete(id); continue; }
    const p = vista.suSchermo(n.x, n.y, n.z), h = n.grosso ? 34 : 26, q = { x: p.x - colX - n.w / 2, y: p.y - h - Math.max(0, n.t - 0.45) * 40, w: n.w, h }, si = vista.inVista(n.x, n.z, 0) && sistema(q);
    n.el.style.visibility = si ? 'visible' : 'hidden'; n.el.style.opacity = String(Math.min(1, (0.95 - n.t) * 4)); if (si) n.el.style.transform = `translate(${Math.round(q.x)}px, ${Math.round(q.y)}px)`; n.el.style.width = n.w + 'px';
  }
}
/** difesa sotto attacco fuori dallo schermo: un tocco e ci sei */
let allarme: { x: number; z: number; fino: number; nome: string } | undefined, toccato = false, introT = 0, rimisura = false, fineT = 0, esito: -1 | 0 | 1 = 0;
function girAllarme() { const el = $('.allarme', elGioco), si = !!allarme && avvisoT < allarme.fino && !presa && !vista.inVista(allarme.x, allarme.z, -1.5) && lez < 0; if (el.hidden === si) { el.hidden = !si; if (si) { el.innerHTML = `${IC.nave}<span>${allarme!.nome} sotto attacco</span>`; suoni.suona('conta'); } } }

function aggiornaHud() {
  const p = partita!, m = p.mani[0], E = Math.floor(m.energia), mano = $('.mano', elGioco);
  const resta = p.fase === 'supplementari' ? DURATA + SUPPLEMENTARI - p.t : DURATA - p.t, s = Math.max(0, Math.ceil(resta)), tm = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`, tE = $('.tempo', elGioco);
  if (tE.textContent !== tm) { tE.textContent = tm; tE.className = 'tempo' + (p.doppia ? ' doppia' : '') + (s <= 10 ? ' fretta' : ''); if (s <= 5 && s > 0 && stato === 'partita') suoni.suona('conta'); }
  const chiave = m.mano.join();
  if (chiave !== ultimoMano) {
    const prima = ultimoMano.split(','); ultimoMano = chiave;
    mano.innerHTML = m.mano.map((id, i) => carta(id, prima.length > 1 && prima[i] !== id ? 'arriva' : '', '<span class="manca"></span>')).join('');
    $('.dopo', elGioco).innerHTML = `Dopo <img src="${disegni[m.coda[0]]}" alt="${CARTE[m.coda[0]].nome}">`; ultimaE = -1;
  }
  [...mano.children].forEach((el, i) => {
    const id = m.mano[i], q = Math.min(1, m.energia / CARTE[id].costo), ok = q >= 1, e = el as HTMLElement;
    if (e.classList.contains('no') && ok) e.classList.add('pronta'); e.classList.toggle('no', !ok); ($('.manca', e)).style.transform = `scaleY(${ok ? 0 : 1 - q})`;
    e.classList.toggle('scelta', presa?.id === id || attesa?.id === id); e.classList.toggle('indica', lezScelta === id && !presa); e.classList.toggle('spedita', sospesa?.id === id); e.classList.toggle('attesa', attesa?.id === id); e.classList.toggle('fuori', !!presa && presa.id === id && presa.campo);
  });
  $('.energia u', elGioco).style.transform = $('.energia s', elGioco).style.transform = `scaleX(${m.energia / 10})`; if (E !== ultimaE) { const eb = $('.energia b', elGioco); if (E > ultimaE && ultimaE >= 0) eb.animate([{ transform: 'scale(1.35)' }, { transform: 'none' }], { duration: 200, easing: 'ease-out' }); ultimaE = E; eb.textContent = String(E); $('.energia', elGioco).classList.toggle('piena', m.energia >= 9.95); }
  const er = $('.eroe', elGioco), vivo = !!p.eroe(0), car = vivo && m.carica >= 100, n = $('.n', er), tn = !vivo ? 'Torna' : car ? 'Suprema!' : Math.floor(m.carica) + '%';
  $('.q', er).style.transform = `scaleY(${m.carica / 100})`; er.classList.toggle('morto', !vivo); er.classList.toggle('carica', car); if (n.textContent !== tn) n.textContent = tn; const rit = vivo ? '' : String(Math.ceil(m.ritorno)); if ($('.rit', er).textContent !== rit) $('.rit', er).textContent = rit;
  if (car && !eraCarica) { suoni.suona('pronta'); vibra('carica'); } eraCarica = car;
  for (const t of torri) { const c = p.corpo(t.id), hp = Math.max(0, Math.ceil(c?.hp ?? 0)); if (hp === t.hp) continue; t.hp = hp; if (!c) { t.el.remove(); continue; } $('b', t.el).textContent = String(hp); $('u', t.el).style.transform = `scaleX(${hp / c.hpMax})`; }
  (['m', 's'] as const).forEach((k, i) => { const el = $('.corone .' + k, elGioco), b = $('b', el), v = String(p.mani[i].corone); if (b.textContent !== v) { b.textContent = v; el.classList.add('bum'); setTimeout(() => el.classList.remove('bum'), 650); } });
}
let avvisoT = 0;
function giraAvvisi(dt: number) {
  avvisoT += dt; if (avvisoR && avvisoT >= avvisoFino) { avvisoR = undefined; $('.avviso', elGioco).classList.remove('va'); } if (avvisoT < avvisoFino || !avvisi.length) return;
  const a = avvisi.shift()!, el = $('.avviso', elGioco); avvisoFino = avvisoT + a.d; el.className = 'avviso bordo ' + a.cl; const pic = a.cl.includes('piccolo'); el.style.top = pic ? vista.margini.su - 12 + (lez >= 0 ? 58 : 0) + 'px' : Math.round(vista.margini.su + (innerHeight - vista.margini.su - vista.margini.giu) * 0.2) + 'px'; el.innerHTML = `<span>${a.t}</span>`; el.style.setProperty('--d', a.d + 's'); void el.offsetWidth; el.classList.add('va'); avvisoR = { x: (pic ? colW / 2 - 165 : 14), y: parseFloat(el.style.top), w: pic ? 330 : colW - 28, h: pic ? 40 : Math.max(36, el.offsetHeight) };
}
function ascolta(ev: Evento[]) {
  for (const e of ev) {
    if (e.t === 'doppia') { avvisa('Energia doppia!', 'viola'); suoni.suonaBrano('fretta'); suoni.suona('corno'); }
    if (e.t === 'supplementari') { avvisa('Supplementari! La prossima difesa decide', 'oro', 2.4, true); suoni.suona('corno'); }
    if (e.t === 'colpito' && partita) { const c = partita.corpo(e.id); if (c && !c.lato && c.genere === 'torre' && !vista.inVista(c.x, c.z, -1.5)) allarme = { x: c.x, z: c.z, fino: avvisoT + 2.6, nome: NOMI_TORRI[c.figura as IdTorre] }; }
    if (e.t === 'torre' && e.galeone) { const c = POSTI[3]; vista.vai(e.lato ? -c.x : c.x, e.lato ? -c.z : c.z, 1.1); }
    if (e.t === 'torre' && !e.galeone) avvisa(e.lato ? 'Difesa distrutta!' : 'Hai perso una difesa!', e.lato ? 'oro' : 'male', 1.8, true);
    if (e.t === 'crollo') avvisa('Ponte crollato!', '', 1.2);
    if (e.t === 'marea' && e.fase !== 'bassa') { avvisa(e.fase === 'avviso' ? 'Sale la marea: via dai ponticelli' : 'Resta solo il ponte grande', 'piccolo', 2.6, true); if (e.fase === 'alta') vibra('ponte'); }
    if (e.t === 'suprema' && !e.lato && lez === 4) setTimeout(() => lez === 4 && lezione(5), 1900);
    if (e.t === 'schiera' && partita && lez === 0) { const c = partita.corpo(e.id); if (c && !c.lato && c.genere !== 'eroe') lezione(1); }
    if (e.t === 'schiera' && partita && lez === 2 && lezT > 0.3) { const c = partita.corpo(e.id); if (c && !c.lato && c.genere !== 'eroe') lezione(3); }
    if (e.t === 'suprema') avvisa(EROI[e.eroe].suprema, e.lato ? 'male' : 'oro', 1.5, true);
    if (e.t === 'torre' && !e.galeone) vibra(e.lato ? 'difesa' : 'persa');
    if (e.t === 'fine') { vibra(e.esito > 0 ? 'vinto' : 'sconfitto'); avvisi.length = 0; const av = $('.avviso', elGioco); av.classList.remove('va'); avvisoFino = 0; avvisoR = undefined; fineT = partita!.corpi.filter((c) => c.figura === 'galeone' && c.hp > 0).length > 1 ? 2.6 : 4.5; esito = e.esito; dati.visto = 1; }
  }
}
function fine(esito: -1 | 0 | 1) {
  if (!partita || stato !== 'partita') return;
  stato = 'fine'; const prese = partita.mani[0].corone, sue = partita.mani[1].corone, S = sfida, affondato = !partita.corpi.some((c) => c.figura === 'galeone' && c.lato === 1);
  let m = S.t === 'amico' ? [20, 30, 50][esito + 1] : premio(S.t === 'libera' ? dati.difficolta : S.t === 'isola' && S.n > 3 ? 'medio' : 'facile', esito, prese), stelle = 0, nuova: IdCarta | undefined, baule: Baule | undefined; dati.monete += m;
  if (S.t === 'isola' && esito > 0) { stelle = 1 + +(sue <= 1) + +affondato; const r = vintaIsola(dati, S.n, stelle); m += r.monete; nuova = r.carta; } if (esito > 0 && S.t !== 'amico') baule = mettiBaule(dati);
  if (esito > 0) dati.vinte++; else if (esito < 0) dati.perse++; else dati.pari++; salva(dati);
  suoni.suonaBrano(null); suoni.suona(esito > 0 ? 'vittoria' : 'sconfitta');
  finestra(`<div class="fine ${esito > 0 ? 'v' : 'p'}">${S.t === 'isola' ? `<p class="dove">${ISOLE[S.n].nome}</p>` : ''}<h1 class="bordo">${esito > 0 ? 'Vittoria!' : esito ? 'Sconfitta' : 'Pareggio'}</h1>${S.t === 'isola' && esito > 0 ? `<div class="tre">${[1, 2, 3].map((k) => IC.stella.replace('<svg', `<svg class="${k <= stelle ? 'si' : ''}" style="animation-delay:${0.3 + k * 0.2}s"`)).join('')}</div><p class="come">${stelle === 3 ? 'Perfetto: galeone affondato e al massimo una difesa persa' : !affondato ? 'Una stella in più se affondi il galeone' : 'Una stella in più se perdi al massimo una difesa'}</p>` : `<div class="tre">${Array.from({ length: N_TORRI }, (_, i) => IC.nave.replace('<svg', `<svg class="${i < prese ? 'si' : ''}" style="animation-delay:${0.35 + i * 0.2}s"`)).join('')}</div>`}<p>${prese} a ${sue}${partita.t > DURATA + SUPPLEMENTARI - 0.1 && esito ? ', deciso dalla difesa messa peggio' : ''}</p><div class="preso">${IC.moneta}<span>0</span></div>${nuova ? `<div class="vinta">${carta(nuova)}<p><b>${CARTE[nuova].nome}</b>Nuova carta: la trovi nella riserva</p></div>` : ''}${baule ? `<button class="grosso" data-fa="baule">${IC.baule} Apri il baule</button>` : S.t === 'amico' ? `<button class="grosso" data-fa="rivincita" ${linea ? '' : 'disabled'}>${linea ? 'Rivincita' : 'L’amico è uscito'}</button>` : `<button class="grosso" data-fa="gioca">Ancora</button>`}<button class="grosso piano" data-fa="casa">Torna a casa</button></div>`);
  const n = $('.preso span', velo), t0 = performance.now() + 700; const conta = () => { const k = Math.min(1, Math.max(0, (performance.now() - t0) / 700)); n.textContent = '+' + Math.round(m * k); if (k < 1 && n.isConnected) requestAnimationFrame(conta); }; conta(); setTimeout(() => stato === 'fine' && suoni.suona('monete'), 750);
}

// ================= dita =================

/** carta in mano: trascinata, oppure toccata e poi un tocco sul campo */
let presa: { id: IdCarta; dito: number; x0: number; y0: number; mossa: boolean; campo: boolean; eraScelta: boolean; px: number; py: number; alza: number; buono: boolean } | undefined, punta: { x: number; z: number } | undefined;
function annullaPresa() { if (presa) { const el = $(`.mano [data-carta=${presa.id}]`, elGioco); if (el) { el.style.transform = ''; el.classList.remove('tira'); } } presa = undefined; punta = undefined; }
/** carta già posata ma con l'energia ancora in arrivo: entra da sola appena basta */
let attesa: { id: IdCarta; x: number; z: number } | undefined;
const MANCA = 1.6;
/** col dito la figura sta un po' più su, così si vede dove cade */
const mirino = () => { const p = presa!; return vista.aTerra(p.px, p.py - p.alza); };
const sulCampo = (y: number) => y < innerHeight - vista.margini.giu;
function aggancia(x: number, z: number) {
  // vicino al bordo della zona permessa la carta si appoggia al posto buono più vicino
  if (!presa || !partita) return { x, z }; x = Math.max(-9.5, Math.min(9.5, x)); z = Math.max(-22.4, Math.min(22.4, z)); if (partita.valido(0, presa.id, x, z)) return { x, z };
  let b = { x, z }, bd = 2.6; for (let i = 0; i < 16; i++) for (const r of [0.6, 1.2, 1.8, 2.4]) { const q = { x: x + Math.cos(i * 0.3927) * r, z: z + Math.sin(i * 0.3927) * r }; if (r < bd && partita.valido(0, presa.id, q.x, q.z)) { bd = r; b = q; } }
  return b;
}
/** la carta vola dalla mano al punto scelto */
function volaCarta(id: IdCarta, x: number, z: number) {
  const da = $(`.mano [data-carta=${id}]`, elGioco)?.getBoundingClientRect(), a = vista.suSchermo(x, 0.8, z); if (!da) return; const el = document.createElement('img'); el.src = disegni[id]; el.className = 'vola'; el.style.cssText = `left:${da.left - colX}px;top:${da.top}px;width:${da.width}px;height:${da.height}px`; elGioco.append(el);
  const dx = a.x - da.left - da.width / 2, dy = a.y - da.top - da.height / 2; el.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${dx * 0.75}px, ${dy * 0.85}px) scale(.75) rotate(-8deg)`, opacity: 1, offset: 0.7 }, { transform: `translate(${dx}px, ${dy}px) scale(.12)`, opacity: 0 }], { duration: 240, easing: 'cubic-bezier(.3,.1,.5,1)' }).onfinish = () => el.remove();
}
function gioca(x: number, z: number) {
  const p = partita!, id = presa!.id, m = p.mani[0], q = aggancia(x, z), manca = CARTE[id].costo - m.energia;
  if (manca > 0 && manca <= MANCA && p.valido(0, id, q.x, q.z)) { attesa = { id, x: q.x, z: q.z }; annullaPresa(); if (lez === 2) $('.dito', elGioco).hidden = true; suoni.suona('tocco'); vibra('presa'); return true; }
  attesa = undefined;
  if (ordina({ f: 'carta', id, x: q.x, z: q.z })) { suoni.suona('carta'); volaCarta(id, q.x, q.z); annullaPresa(); vibra('giu'); return true; }
  suoni.suona('no'); vibra('no'); { const el = $(`.mano [data-carta=${id}]`, elGioco); if (el) { el.style.transform = ''; el.classList.remove('tira'); } } const M = $('.mano', elGioco); M.classList.remove('scuoti'); void M.offsetWidth; M.classList.add('scuoti');
  if (m.energia < CARTE[id].costo) avvisa('Manca energia', 'piccolo', 0.9, true); else avvisa('Qui non puoi schierare', 'piccolo', 0.9, true);
  return false;
}
addEventListener('pointerdown', (e) => {
  suoni.sveglia(); if (stato !== 'partita' || !partita) return;
  const t = e.target as HTMLElement, c = t.closest<HTMLElement>('.mano .carta');
  if (c) { const id = c.dataset.carta as IdCarta, era = presa?.id === id; presa = { id, dito: e.pointerId, x0: e.clientX, y0: e.clientY, mossa: false, campo: false, eraScelta: era, px: e.clientX, py: e.clientY, alza: e.pointerType === 'touch' ? 34 : 0, buono: true }; punta = undefined; if (attesa?.id === id) { attesa = undefined; presa.eraScelta = true; } if (!era) { suoni.suona('tocco'); vibra('presa'); } c.classList.add('scelta'); return; }
  if (t !== tela) return; toccato = true;
  if (presa) { const q = vista.aTerra(e.clientX, e.clientY); if (q) { presa.dito = e.pointerId; presa.mossa = presa.campo = true; presa.px = e.clientX; presa.py = e.clientY; presa.alza = 0; punta = q; } return; }
  dita.set(e.pointerId, { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: performance.now(), mosso: dita.size > 0 }); vista.prendi(); if (dita.size > 1) for (const d of dita.values()) d.mosso = true;
});
/** dita sul campo: una scorre, due ingrandiscono, un tocco muove l'eroe */
const dita = new Map<number, { x: number; y: number; x0: number; y0: number; t: number; mosso: boolean }>();
function toccoCampo(x: number, y: number) {
  const q = vista.aTerra(x, y); if (!q || !partita) return;
  // un tocco sopra un nemico: l'eroe va a prenderlo
  let chi = 0, md = 36; for (const c of partita.corpi) { if (!c.lato || c.hp <= 0) continue; const s = vista.suSchermo(c.x, c.c.vola ? 2.2 : 1, c.z), m = (c.c.mezza ?? 0) * vista.scala, d = Math.hypot(Math.max(0, Math.abs(s.x - x) - m), s.y - y) - (c.c.raggio - 0.4) * vista.scala * 0.6; if (d < md) { md = d; chi = c.id; } }
  if (chi && ordina({ f: 'prendi', chi })) { if (lez === 3) setTimeout(() => lez === 3 && lezione(4), 2600); vista.obbedisci(); suoni.suona('scudo'); vibra('bersaglio'); return; }
  if (Math.abs(q.x) < 10 && Math.abs(q.z) < 23 && ordina({ f: 'vai', x: q.x, z: q.z })) { vista.obbedisci(); vibra('ordine'); const o = duello ? q : partita.eroe(0)!.ordine!; vista.bandiera(o.x, o.z); suoni.suona('tocco'); if (lez === 1) setTimeout(() => lez === 1 && lezione(2), 1200); }
}
addEventListener('pointermove', (e) => {
  if (stato !== 'partita') return;
  if (presa) {
    if (presa.dito !== e.pointerId) return; presa.px = e.clientX; presa.py = e.clientY;
    if (Math.hypot(e.clientX - presa.x0, e.clientY - presa.y0) > 10) presa.mossa = true;
    if (presa.mossa) { const era = presa.campo; presa.campo = sulCampo(e.clientY - presa.alza); punta = presa.campo ? mirino() ?? undefined : undefined; if (presa.campo && !era) vibra('campo');
      // finché è sopra la mano, la carta segue il dito
      const el = $(`.mano [data-carta=${presa.id}]`, elGioco); if (el) { el.classList.toggle('tira', !presa.campo); el.style.transform = presa.campo ? '' : `translate(${e.clientX - presa.x0}px, ${e.clientY - presa.y0 - 13}px) scale(1.08) rotate(${Math.max(-14, Math.min(14, (e.clientX - presa.x0) * 0.12))}deg)`; } } return;
  }
  const d = dita.get(e.pointerId); if (!d) return; const ora = performance.now(), dx = e.clientX - d.x, dy = e.clientY - d.y;
  if (dita.size > 1) { const o = [...dita.entries()].find(([k]) => k !== e.pointerId)![1], prima = Math.hypot(d.x - o.x, d.y - o.y), dopo = Math.hypot(e.clientX - o.x, e.clientY - o.y); if (prima > 20) vista.zooma(dopo / prima); vista.sposta(dx / 2, dy / 2, (ora - d.t) / 1000); }
  else { if (!d.mosso && Math.hypot(e.clientX - d.x0, e.clientY - d.y0) > 9) d.mosso = true; if (d.mosso) vista.sposta(dx, dy, (ora - d.t) / 1000); }
  if (d.mosso) { if (Math.hypot(e.clientX - d.x0, e.clientY - d.y0) > 40) scorso = true; d.x = e.clientX; d.y = e.clientY; d.t = ora; }
});
const lascia = (e: PointerEvent) => {
  const d = dita.get(e.pointerId); if (d) { dita.delete(e.pointerId); if (!dita.size) vista.molla(); if (!d.mosso && e.type === 'pointerup' && stato === 'partita') toccoCampo(e.clientX, e.clientY); return; }
  if (!presa || presa.dito !== e.pointerId || stato !== 'partita') return;
  presa.dito = -1;
  if (e.type === 'pointercancel') { annullaPresa(); return; }
  if (presa.campo && punta) { if (!gioca(punta.x, punta.z)) { presa.campo = false; punta = undefined; } }
  else if (presa.mossa || presa.eraScelta) annullaPresa();
};
addEventListener('pointerup', lascia); addEventListener('pointercancel', lascia);
addEventListener('wheel', (e) => { if (stato === 'partita' && e.target === tela) { toccato = true; if (e.ctrlKey) vista.zooma(Math.exp(-e.deltaY * 0.01)); else { vista.prendi(); vista.sposta(0, -e.deltaY * 0.6); vista.molla(); } } }, { passive: true });
addEventListener('contextmenu', (e) => e.preventDefault());

addEventListener('click', (e) => {
  const b = (e.target as HTMLElement).closest<HTMLElement>('button'); if (!b || b.closest('.mano')) return;
  const d = b.dataset; if (d.fa !== 'suprema') suoni.suona('tocco');
  if (d.isola) mostraIsola(+d.isola);
  else if (d.salpa) { sfida = { t: 'isola', n: +d.salpa }; inizia(); }
  else if (d.scheda) { scheda = d.scheda as typeof scheda; scambia = undefined; mostraScheda(); }
  else if (d.dif) { dati.difficolta = d.dif as Difficolta; salva(dati); mostraScheda(); }
  else if (d.eroe) { dati.eroe = d.eroe as IdEroe; salva(dati); mostraScheda(); }
  else if (d.sali) { if (sali(dati, d.sali as IdCarta)) { salva(dati); suoni.suona('livello'); mostraScheda(); dettaglio(d.sali as IdCarta); } }
  else if (d.usa) { scambia = d.usa as IdCarta; velo.hidden = true; mostraScheda(); }
  else if (d.lev) { const k = d.lev as 'musica'; dati[k] = !dati[k]; salva(dati); applicaSuoni(); vista.scosse = dati.scosse; accendiVibra(dati.vibra); if (k === ('vibra' as string) && dati.vibra) vibra('medio'); stato === 'pausa' ? pausa() : duello ? opzioniDuello() : impostazioni(); }
  else if (d.carta && !velo.contains(b)) { const id = d.carta as IdCarta; if (scambia && dati.mazzo.includes(id)) { dati.mazzo[dati.mazzo.indexOf(id)] = scambia; scambia = undefined; salva(dati); mostraScheda(); } else if (!scambia) dettaglio(id); }
  else switch (d.fa) {
    case 'gioca': if (stato === 'casa') sfida = { t: 'libera' }; inizia(); break;
    case 'salta': dati.visto = 1; salva(dati); lezione(6); break;
    case 'guida': sfida = { t: 'guida' }; inizia(); break;
    case 'baule': mostraBaule(); break;
    case 'apri': apriBaule(); break;
    case 'amico': stanza(); break;
    case 'crea': void crea(); break;
    case 'entra': void entra(); break;
    case 'molla': chiudiFilo(); velo.hidden = true; break;
    case 'copia': void navigator.clipboard?.writeText(camera?.codice ?? '').then(() => { b.textContent = 'Copiato'; }, () => {}); break;
    case 'rivincita': b.setAttribute('disabled', ''); b.textContent = 'Aspetto l’amico…'; ancora[0] = true; linea?.manda({ t: 'ancora' }); riparti(); break;
    case 'esci': opzioniDuello(); break;
    case 'continua': velo.hidden = true; break;
    case 'casa': chiudiFilo(); casa(); break;
    case 'impostazioni': impostazioni(); break;
    case 'chiudi': velo.hidden = true; break;
    case 'annulla': scambia = undefined; mostraScheda(); break;
    case 'saliEroe': if (sali(dati, dati.eroe)) { salva(dati); suoni.suona('livello'); mostraScheda(); vista.fx.scintille(-2.4, 1.6, 28.6, 30, '#fff3c4', '#ffb13d', 6, 0.5); } break;
    case 'grafica': dati.grafica = dati.grafica === 'auto' ? 'alta' : dati.grafica === 'alta' ? 'bassa' : 'auto'; salva(dati); vista.qualita(dati.grafica === 'bassa'); lento = 0; stato === 'pausa' ? pausa() : duello ? opzioniDuello() : impostazioni(); break;
    case 'mappa': toccato = true; vista.tutta(); break;
    case 'corri': if (allarme) { toccato = true; vista.vai(allarme.x, allarme.z); } break;
    case 'pausa': if (stato === 'partita' && partita?.fase !== 'finita') pausa(); break;
    case 'riprendi': velo.hidden = true; stato = 'partita'; break;
    case 'abbandona': chiudiFilo(); casa(); break;
    case 'suprema': if (stato === 'partita' && partita) { if (ordina({ f: 'suprema' })) vibra('pesante'); else { suoni.suona('no'); vibra('no'); } } break;
  }
});
addEventListener('keydown', (e) => {
  if (stato !== 'partita' || !partita) { if (e.key === 'Escape' && !velo.hidden) velo.querySelector<HTMLElement>('[data-fa=riprendi],[data-fa=chiudi]')?.click(); return; }
  const fr = ({ ArrowUp: [0, -5], ArrowDown: [0, 5], ArrowLeft: [-4, 0], ArrowRight: [4, 0] } as Record<string, number[]>)[e.key]; if (fr) { toccato = true; vista.vai(vista.fuoco.x + fr[0], vista.fuoco.z + fr[1]); return; } if (e.key === 'm') { vista.tutta(); return; }
  if (e.key >= '1' && e.key <= '4') presa = { id: partita.mani[0].mano[+e.key - 1], dito: -1, x0: 0, y0: 0, mossa: false, campo: false, eraScelta: false, px: 0, py: 0, alza: 0, buono: true }; else if (e.key === ' ') { e.preventDefault(); ordina({ f: 'suprema' }); } else if (e.key === 'Escape') presa ? annullaPresa() : duello ? opzioniDuello() : pausa();
});
document.addEventListener('visibilitychange', () => { suoni.pausa(document.hidden); if (document.hidden && stato === 'partita' && !duello && partita?.fase !== 'finita') pausa(); });

// ================= giro =================

function misura() {
  const b = $('.basso', elGioco); document.documentElement.style.setProperty('--fondo', (b?.offsetHeight ?? 190) + 'px'); vista.margini = { su: ($('.alto', elGioco)?.getBoundingClientRect().bottom ?? 50) + 18, giu: b && !elGioco.hidden ? b.offsetHeight + 4 : 180 };
  vista.misura(innerWidth, innerHeight); const c = $('#colonna').getBoundingClientRect(); colX = c.left; colW = c.width; const e = $('.avviso', elGioco); if (e) { avvisoR = undefined; }
}
addEventListener('resize', misura);
let prima = 0, lento = 0;
function giro(ora: number) {
  requestAnimationFrame(giro);
  const vero = (ora - prima) / 1000, dt = Math.min(0.05, vero); prima = ora;
  if (stato === 'pausa') return;
  if (stato === 'partita' && partita) {
    resto += duello ? (vista.tempo(dt), vero < 1 ? Math.min(vero, 0.25) : 0.25) * (duello.ritardo > 3 ? 1.5 : 1) : dt * vista.tempo(dt);
    while (resto >= PASSO) {
      resto -= PASSO; if (duello) { if (partita.fase !== 'finita' && !duello.passo()) { fermo += PASSO; resto = 0; break; } fermo = 0; } else { if (lez < 0 || lez > 5) nemico!.passo(PASSO); partita.passo(); }
      if (partita.eventi.length) { const e = partita.eventi; partita.eventi = []; vista.eventi(e); ascolta(e); }
    }
    if (sospesa && (!partita.mani[0].mano.includes(sospesa.id) || performance.now() > sospesa.fino)) sospesa = undefined; if (duello) { const el = $('.aspetta', elGioco), si = fermo > 0.9; if (el.hidden === si) el.hidden = !si; }
    if (presa && !partita.mani[0].mano.includes(presa.id)) annullaPresa();
    if (presa?.campo) { // carta vicino al bordo: il campo scorre da solo
      const su = vista.margini.su + 46, giu = innerHeight - vista.margini.giu - 26, f = vista.fuoco; let dz = 0, dx = 0; if (presa.dito >= 0) { if (presa.py < su) dz = -1; else if (presa.py > giu) dz = 1; if (presa.px < colX + 30) dx = -1; else if (presa.px > colX + colW - 30) dx = 1; }
      if (dz || dx) { f.z += dz * dt * 12; f.x += dx * dt * 6; punta = mirino() ?? undefined; }
    }
    if (presa?.campo && punta) { const q = aggancia(punta.x, punta.z), ok = partita.valido(0, presa.id, q.x, q.z); if (ok !== presa.buono) { presa.buono = ok; vibra('campo'); } vista.anteprima(presa.id, q.x, q.z, ok, dt); }
    else if (attesa) {
      const a = attesa, m = partita.mani[0], libera = partita.valido(0, a.id, a.x, a.z);
      if (!m.mano.includes(a.id) || !libera) attesa = undefined;
      else if (m.energia >= CARTE[a.id].costo) { attesa = undefined; if (ordina({ f: 'carta', id: a.id, x: a.x, z: a.z })) { suoni.suona('carta'); volaCarta(a.id, a.x, a.z); vibra('giu'); } }
      else vista.anteprima(a.id, a.x, a.z, true, dt, 1 - (CARTE[a.id].costo - m.energia) / MANCA);
    } else vista.anteprima();
    if (fineT > 0 && (fineT -= dt) <= 0) { fine(esito); return; }
    if (introT > 0 && (introT -= dt) <= 0 && !toccato) vista.vai(0, 15.5, 1);
    for (const n of numeri.values()) n.t += dt; aggiornaHud(); if (rimisura) { rimisura = false; misura(); } giraAvvisi(dt); girAllarme(); giraLezione(dt);
    // se il telefono fatica, si alleggerisce da solo
    if (dati.grafica === 'auto' && lento >= 0) { lento = vero > 0.027 && vero < 0.3 ? lento + vero : Math.max(0, lento - vero * 0.5); if (lento > 2.2) lento = vista.alleggerisci() ? 0 : -1; }
  } else vista.anteprima();
  vista.disegna(dt, stato === 'partita' ? resto / PASSO : 1);
  if (stato === 'partita') { mettiTorri(); const b = $('[data-fa=mappa]', elGioco), l = String(vista.lontana); if (b.getAttribute('aria-pressed') !== l) b.setAttribute('aria-pressed', l); }
}

async function avvia() {
  await Promise.race([Promise.all([document.fonts.load('900 20px "Grandstander Variable"'), prontoSnello]), new Promise((r) => setTimeout(r, 2500))]);
  disegni = vista.ritratti([...ELENCO, 'bruna', 'vesper']); capitani = vista.ritratti([...new Set(ISOLE.map((i) => i.figura))], 1);
  casa(); misura(); requestAnimationFrame((t) => { prima = t; giro(t); });
  const c = $('#carica'); c.style.opacity = '0'; setTimeout(() => c.remove(), 450);
  if (new URLSearchParams(location.search).has('prova')) Object.assign(window, { __g: { giro, vista, dati, salva, inizia, mostraScheda, parti(s: typeof sfida) { sfida = s; inizia(); }, get lez() { return lez; }, get duello() { return duello; }, get p() { return partita; }, get stato() { return stato; } } });
}
void avvia().catch((e: unknown) => { console.error(e); $('#carica').innerHTML = '<p style="font-size:18px;padding:0 24px;text-align:center">Il gioco non parte su questo telefono: serve la grafica 3D del browser. Prova ad aggiornarlo o ad aprire la pagina in un altro browser.</p>'; });
