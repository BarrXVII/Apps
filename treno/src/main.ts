import '@fontsource/big-shoulders-display/latin-800';
import '@fontsource/barlow-condensed/latin-500.css';
import '@fontsource/barlow-condensed/latin-700.css';
import './styles.css';
import { Battaglia, Dono, Ev, Partita, alza, avanza, caso, costoLivello, costoRipara, doni, eBoss, nuovaPartita, passo, prendi, scegliLinee, vitaMax } from './sim';
import { IdLinea, IdLoco, LINEE, LOCO, NEMICI, PREGI, REGIONI, VAGONI } from './data';
import { Scena } from './scena';
import { IC } from './icone';
import { audio, avvia, silenzia, suono, volumi } from './audio';

/* ---------- quello che resta tra una partita e l'altra ---------- */
interface Sosta { p: Partita; doni: Dono[]; restano: number; linee: IdLinea[] }
interface Memoria { sosta: Sosta | null; record: number; vinte: number; loco: IdLoco[]; scelta: IdLoco; visti: string[]; mus: number; fx: number; tremito: boolean }
const CHIAVE = 'ultimotreno:1';
const mem: Memoria = { sosta: null, record: 0, vinte: 0, loco: ['berta'], scelta: 'berta', visti: [], mus: 0.7, fx: 0.9, tremito: !matchMedia('(prefers-reduced-motion:reduce)').matches };
try { Object.assign(mem, JSON.parse(localStorage.getItem(CHIAVE) ?? '{}')); } catch { /* prima volta */ }
const salva = () => { try { localStorage.setItem(CHIAVE, JSON.stringify(mem)); } catch { /* senza memoria si gioca lo stesso */ } };
audio.mus = mem.mus; audio.fx = mem.fx;

const ui = document.getElementById('ui')!, tela = document.getElementById('scena') as HTMLCanvasElement;
const sc = new Scena(tela); sc.tremito = mem.tremito;
let b: Battaglia | null = null, p: Partita | null = null, sosta: Sosta | null = null, pausa = false, mira: { x: number; z: number } | null = null, dito = -1, ditoXY = [0, 0], lento = 0, fermo = 0, modo: 'titolo' | 'gioco' | 'arrivo' | 'stazione' | 'fine' = 'titolo', attesa = 0, aggiornaHud = () => {};
const $ = <T extends HTMLElement = HTMLElement>(s: string) => ui.querySelector<T>(s)!;
const su = (s: string, f: (e: HTMLElement) => void) => ui.querySelectorAll<HTMLElement>(s).forEach((e) => e.addEventListener('click', () => { avvia(); f(e); }));

/* ---------- titolo ---------- */
function titolo() {
  modo = 'titolo'; b = null; p = null; audio.intensita = 0; audio.boss = false; sc.svuota(); sc.fx.pulisci(); sc.mondo.stazione.visible = false; sc.mondo.imposta(0); sc.vista = 'titolo'; sc.parti(); sc.v = 24; sc.trenoSalvato([{ kind: 'loco', lv: 1, hp: 1 }, ...LOCO[mem.scelta].vagoni.map((kind) => ({ kind, lv: 1, hp: 1 })), { kind: 'serra', lv: 1, hp: 1 }, { kind: 'cannone', lv: 1, hp: 1 }], true); sc.salta(); disegnaTitolo();
}
function disegnaTitolo() {
  const s = mem.sosta;
  ui.innerHTML = `<div class="sch titolo"><h1>Ultimo<br>Treno</h1><p>Il mondo si è gelato. A sud, oltre tre terre, c’è ancora una città calda.${mem.record ? ` Record: ${mem.record} persone in salvo.` : ''}</p>
  <div class="loc">${(Object.keys(LOCO) as IdLoco[]).map((k) => { const ok = mem.loco.includes(k); return `<button data-l="${k}" class="${mem.scelta === k ? 'on' : ''}" ${ok ? '' : 'disabled'}>${LOCO[k].nome}<small>${ok ? LOCO[k].cosa : LOCO[k].sblocca}</small></button>`; }).join('')}</div>
  <div class="riga">${s ? '<button class="big" id="cont">Riprendi il viaggio</button><button class="sec" id="nuova">Nuovo viaggio</button>' : '<button class="big" id="nuova">Si parte</button>'}</div></div>`;
  su('[data-l]', (e) => { mem.scelta = e.dataset.l as IdLoco; salva(); suono('tocco'); titolo(); });
  su('#cont', () => { sosta = mem.sosta!; p = sosta.p; suono('prendi'); entraStazione(); });
  su('#nuova', () => { suono('fischio'); mem.sosta = null; salva(); p = nuovaPartita(mem.scelta, (Date.now() ^ (Math.random() * 1e9)) >>> 0); parti(); });
}

/* ---------- battaglia ---------- */
function parti() {
  const q = p!; modo = 'gioco'; mira = null; dito = -1; attesa = 0; lento = 0; sc.svuota(); sc.mondo.imposta(q.regione); b = new Battaglia(q, caso(q.seme + passo(q) * 7919)); sc.vista = 'gioco'; sc.treno(b.v, true); sc.parti(); audio.boss = false; audio.intensita = 0.35;
  ui.innerHTML = `<div class="hud"><div class="lampo"></div><div class="conta"><span class="ro">${IC.rottami}<b id="ro"></b></span><span>${IC.gente}<b id="ge"></b></span></div><div class="linea"><span id="ln"></span><i><b id="lb"></b></i></div><button class="pausa" id="pa" aria-label="Pausa">${IC.pausa}</button><div class="avviso" role="status"></div><div class="vagoni" id="vv"></div><div class="az"><button class="tasto fr" id="fr" aria-label="Frena">${IC.freno}</button><button class="tasto ul" id="ul" aria-label="Suprema"></button></div></div>`;
  $('#pa').addEventListener('click', () => metti(true));
  $('#fr').addEventListener('pointerdown', (e) => { e.preventDefault(); avvia(); frena(); }); $('#ul').addEventListener('pointerdown', (e) => { e.preventDefault(); avvia(); suprema(); });
  let firma = '', ulK = ''; const pronte = new Set<number>(b.v.filter((w) => w.ult >= 1).map((w) => w.id));
  aggiornaHud = () => {
    if (!b) return; const f = b.v.map((w) => w.id).join();
    if (f !== firma) { firma = f; $('#vv').innerHTML = b.v.map((w, i) => `<button class="v" data-i="${i}" aria-label="${VAGONI[w.kind].nome}"><span class="c"></span>${IC[w.kind]}<span class="h"><u></u></span></button>`).join(''); ui.querySelectorAll<HTMLElement>('.v').forEach((e) => e.addEventListener('pointerdown', (ev) => { ev.preventDefault(); avvia(); vai(+e.dataset.i!); })); }
    const mir = b.boss?.modo === 'carica' ? b.boss.mirati ?? [] : [];
    ui.querySelectorAll<HTMLElement>('.v').forEach((e, i) => { const w = b!.v[i], h = w.hp / w.max; e.className = `v${b!.cap.a === i ? ' qui' : ''}${w.ult >= 1 ? ' piena' : ''}${w.fuoco > 0 ? ' fuoco' : ''}${mir.includes(w.id) ? ' mira' : ''}`; (e.children[0] as HTMLElement).style.transform = `scaleY(${w.ult})`; const q = e.children[2] as HTMLElement; q.className = 'h' + (h < 0.3 ? ' b' : h < 0.6 ? ' m' : ''); (q.firstChild as HTMLElement).style.transform = `scaleX(${Math.max(0, h)})`; if (w.ult >= 1 && !pronte.has(w.id)) { pronte.add(w.id); suono('pronta'); } if (w.ult < 1) pronte.delete(w.id); });
    $('#ro').textContent = String(Math.floor(b.p.rottami)); $('#ge').textContent = String(b.p.pass);
    const B = b.boss; $('.linea').classList.toggle('boss', !!B); $('#ln').textContent = B ? NEMICI[B.k].nome : b.finale ? 'Qualcosa si avvicina…' : LINEE[b.p.linea].nome; $('#lb').style.transform = `scaleX(${B ? Math.max(0, B.hp / B.max) : b.avanti})`;
    const w = b.v[b.cap.a]; if (w) { const u = $('#ul'); if (ulK !== w.kind) { ulK = w.kind; u.innerHTML = IC[w.kind]; u.setAttribute('aria-label', 'Suprema: ' + VAGONI[w.kind].suprema); } u.style.setProperty('--p', String(w.ult)); u.classList.toggle('ok', w.ult >= 1 && b.cap.fermo); }
    const fr = $('#fr'), max = 13 * (b.pregio('freni') ? 0.65 : 1) * (b.p.loco === 'cometa' ? 0.75 : 1); fr.style.setProperty('--p', String(1 - b.frenoCd / max)); fr.classList.toggle('ok', b.frenoCd <= 0); fr.classList.toggle('adesso', b.frenoCd <= 0 && !!B && B.modo === 'carica' && !!B.mirati?.length && B.mt! > B.durata! - 0.95);
  };
  aggiornaHud(); const primo = q.regione === 0 && q.tratta === 0;
  avviso(eBoss(q) ? REGIONI[q.regione].frase : primo && !mem.visti.includes('mira') ? 'Tieni il dito sui nemici: miri e spari tu' : `${REGIONI[q.regione].nome}, tratta ${q.tratta + 1} di 4`, 4.2);
}
let avT = 0, avP = 0;
/** Una sola riga di avvisi: quello nuovo sostituisce il vecchio, così niente si sovrappone. */
function avviso(s: string, dur = 2, cl = '', peso = 1) { const e = ui.querySelector<HTMLElement>('.avviso'); if (!e || (avT > 0 && peso < avP)) return; if (avT > 0 && e.textContent === s) { avT = Math.max(avT, dur); return; } avP = peso; avT = dur; e.className = 'avviso'; void e.offsetWidth; e.textContent = s; e.className = `avviso si ${cl}`; }
const visto = (k: string) => { if (mem.visti.includes(k)) return false; mem.visti.push(k); salva(); return true; };
function vai(i: number) { b?.vai(i); if (!mem.visti.includes('corri')) visto('corri'); }
function frena() { if (pausa || !b) return; if (!b.frena()) suono('no'); }
function suprema() { if (pausa || !b) return; if (!b.suprema()) { suono('no'); const w = b.dove(); if (w) avviso(`${VAGONI[w.kind].suprema}: carica al ${Math.floor(w.ult * 100)}%`, 1.2); } else visto('suprema'); }
function evento(e: Ev) {
  if (!b) return; sc.evento(e, b); suono(e.t);
  switch (e.t) {
    case 'suprema': lento = 0.62; avviso(e.s!, 1.7, 'su', 5); break;
    case 'vagonePerso': avviso(`${VAGONI[e.k as never as 'cura'].nome} perduta: ${e.n} persone disperse`.replace(/^(Cannone|Lanciafiamme|Arpione) perduta/, '$1 perduto'), 3, 'male', 4); fermo = 0.09; break;
    case 'incendio': avviso('Vagone in fiamme: corri a spegnerlo', 2.4, 'male', 2); break;
    case 'minaccia': if (e.n) avviso(mem.visti.includes('freno') ? 'Frena all’ultimo istante!' : 'Frena quando il pulsante diventa rosso!', 2.2, 'male', 3); else avviso('Colpiscilo per interromperlo!', 1.6, 'male', 3); break;
    case 'schivato': visto('freno'); lento = 0.35; avviso(e.s!, 1.4, 'su', 4); break;
    case 'schianto': fermo = 0.08; break;
    case 'nasce': if (e.k === 'orso' || e.k === 'verme' || e.k === 'nero') { audio.boss = true; avviso(NEMICI[e.k].nome, 2.8, 'su', 4); } break;
    case 'morto': if (e.k === 'orso' || e.k === 'verme' || e.k === 'nero') { lento = 1.6; suono('impattoTitano'); audio.boss = false; avviso(`${NEMICI[e.k].nome}: abbattuto`, 3, 'su', 6); if (e.k === 'orso') sblocca('cometa'); if (e.k === 'verme') sblocca('colosso'); } break;
    case 'perso': lento = 1.5; attesa = 3; modo = 'arrivo'; break;
    case 'arrivo': modo = 'arrivo'; mira = null; attesa = b.finale ? 3.4 : 0.9; break;
  }
}
function sblocca(k: IdLoco) { if (!mem.loco.includes(k)) { mem.loco.push(k); salva(); } }
function consigli() { if (!b || b.stato !== 'corsa') return; const w = b.dove(); if (b.t > 8 && !mem.visti.includes('corri')) { avviso('Tocca un altro vagone per correrci sopra', 0.5); } else if (w && w.ult >= 1 && !mem.visti.includes('suprema') && b.n.length > 1) avviso('Suprema carica: premi il pulsante grande', 0.5); }

function dopoBattaglia() {
  const q = p!; if (b!.stato === 'perso') return fine(false);
  b!.chiudi(); const maledetta = !b!.finale && LINEE[q.linea].dono; const r = caso(q.seme + passo(q) * 31 + 7); const eraBoss = b!.finale;
  if (!avanza(q)) return fine(true);
  sosta = { p: q, doni: doni(q, r), restano: maledetta || eraBoss ? 2 : 1, linee: eBoss(q) ? [] : scegliLinee(q, r) }; mem.sosta = sosta; salva(); suono('fischio');
  sc.svuota(); if (eraBoss) { sc.mondo.imposta(q.regione); sc.v = 24; } b = null; sc.trenoSalvato(q.vagoni, true); sc.vista = 'stazione'; sc.arrivo(); modo = 'stazione'; audio.intensita = 0.1; ui.innerHTML = ''; attesa = 3.1;
}
function entraStazione() { const q = p!; sc.svuota(); sc.mondo.imposta(q.regione); sc.trenoSalvato(q.vagoni, true); sc.vista = 'stazione'; sc.v = 0; sc.vTar = 0; sc.mondo.stazione.visible = true; sc.mondo.stazione.position.set(1, 0, 0); modo = 'stazione'; audio.intensita = 0.1; attesa = 0; stazione(); }

/* ---------- stazione ---------- */
function testoDono(d: Dono, q: Partita) {
  if (d.t === 'vagone') { const v = VAGONI[d.kind]; return { i: d.kind, t: v.nome, c: v.cosa, e: `Suprema: ${v.suprema}` + (d.lv > 1 ? `. Livello ${d.lv}` : '') }; }
  if (d.t === 'pregio') return { i: d.id, t: PREGI[d.id].nome, c: PREGI[d.id].cosa, e: 'Vale per tutto il viaggio' };
  if (d.t === 'livello') { const v = q.vagoni[d.i]; return { i: 'livello', t: VAGONI[v.kind].nome + ' +1', c: `Passa al livello ${v.lv + 1}: più danni e più vita.`, e: 'Gratis' }; }
  return { i: 'scorte', t: 'Scorte', c: '40 rottami da spendere in officina.', e: '' };
}
function stazione() {
  const s = sosta!, q = s.p; if (s.restano <= 0) return deposito();
  ui.innerHTML = `<div class="sch fer"><h2>${s.restano > 1 ? 'Scegli due doni' : 'Scegli un dono'}</h2><div class="big3">${s.doni.map((d, i) => { const o = testoDono(d, q); return `<button data-d="${i}"><span class="t">${IC[o.i]}${o.t}</span><span>${o.c}</span><em>${o.e}</em></button>`; }).join('')}</div><p>A bordo ci sono ${q.pass} persone.</p></div>`;
  su('[data-d]', (e) => { const i = +e.dataset.d!; prendi(q, s.doni[i]); s.restano--; suono('prendi'); s.doni = doni(q, caso(q.seme + passo(q) * 53 + s.restano)); salva(); sc.trenoSalvato(q.vagoni); stazione(); });
}
let sel = 0;
function deposito() {
  const s = sosta!, q = s.p; sel = Math.min(sel, q.vagoni.length - 1); const v = q.vagoni[sel], D = VAGONI[v.kind], max = vitaMax(q, v.kind, v.lv), cr = costoRipara(q, v), cl = costoLivello(v), tot = q.vagoni.reduce((a, o) => a + costoRipara(q, o), 0), boss = eBoss(q);
  ui.innerHTML = `<div class="sch dep"><div class="cima"><div class="conta"><span class="ro">${IC.rottami}<b>${Math.floor(q.rottami)}</b></span><span>${IC.gente}<b>${q.pass}</b></span></div><h2>${REGIONI[q.regione].nome}</h2><button class="bi" style="height:38px" id="tut" ${tot && q.rottami >= 1 ? '' : 'disabled'}><span>Ripara tutto ${tot ? IC.rottami + tot : ''}</span></button></div><div></div>
  <div class="sotto"><div class="pan"><div class="det"><div class="n">${D.nome}, livello ${v.lv}<small>${D.cosa}</small></div>
  ${sel > 0 ? `<button class="bi" id="ind" aria-label="Sposta indietro" ${sel < q.vagoni.length - 1 ? '' : 'disabled'}>${IC.sx}</button><button class="bi" id="ava" aria-label="Sposta avanti" ${sel > 1 ? '' : 'disabled'}>${IC.dx}</button>` : ''}
  <button class="bi" id="rip" ${v.hp < max && q.rottami >= 1 ? '' : 'disabled'}><span>${IC.chiave}Ripara</span><span>${v.hp < max ? IC.rottami + cr : 'Intero'}</span></button><button class="bi" id="liv" ${v.lv < 3 && q.rottami >= cl ? '' : 'disabled'}><span>${IC.su}Potenzia</span><span>${v.lv < 3 ? IC.rottami + cl : 'Al massimo'}</span></button></div>
  <div class="vagoni">${q.vagoni.map((o, i) => { const h = o.hp / vitaMax(q, o.kind, o.lv); return `<button class="v ${i === sel ? 'qui' : ''}" data-s="${i}" aria-label="${VAGONI[o.kind].nome}">${'<span></span>'}${IC[o.kind]}<span class="h ${h < 0.3 ? 'b' : h < 0.6 ? 'm' : ''}"><u style="transform:scaleX(${h})"></u></span></button>`; }).join('')}</div></div>
  <div class="lin">${boss ? `<button class="capo" data-via="sicura">${NEMICI[REGIONI[q.regione].boss].nome}<small>${REGIONI[q.regione].frase}</small></button>` : s.linee.map((l) => { const L = LINEE[l]; return `<button data-via="${l}">${L.nome}<small>${L.cosa}</small><span class="g"><span>${IC.gente}+${L.pass}</span><span>${IC.rottami}×${String(L.rott).replace('.', ',')}</span></span></button>`; }).join('')}</div></div></div>`;
  const ridai = (k = 'prendi') => { suono(k); salva(); sc.trenoSalvato(q.vagoni, true); deposito(); };
  const ripara = (o: typeof v) => { const m = vitaMax(q, o.kind, o.lv), c = costoRipara(q, o), n = Math.min(c, Math.floor(q.rottami)); q.rottami -= n; o.hp = n >= c ? m : Math.min(m, o.hp + n * 5); };
  su('[data-s]', (e) => { sel = +e.dataset.s!; suono('tocco'); deposito(); }); su('#rip', () => { ripara(v); ridai(); }); su('#tut', () => { [...q.vagoni].sort((a, c) => a.hp - c.hp).forEach(ripara); ridai(); }); su('#liv', () => { q.rottami -= cl; alza(q, sel); ridai(); });
  const sposta = (d: number) => { const j = sel + d; [q.vagoni[sel], q.vagoni[j]] = [q.vagoni[j], q.vagoni[sel]]; sel = j; ridai('tocco'); }; su('#ind', () => sposta(1)); su('#ava', () => sposta(-1));
  su('[data-via]', (e) => { q.linea = e.dataset.via as IdLinea; suono('fischio'); sosta = null; parti(); sc.v = 0; });
}

/* ---------- fine ---------- */
function fine(vinto: boolean) {
  const q = p!, salvi = vinto ? q.pass : 0, nuovo = salvi > mem.record; mem.sosta = null; if (vinto) { mem.vinte++; mem.record = Math.max(mem.record, salvi); } salva(); modo = 'fine'; audio.intensita = vinto ? 0.3 : 0; audio.boss = false;
  if (vinto) { sc.svuota(); sc.fx.pulisci(); sc.mondo.imposta(3); sc.trenoSalvato(q.vagoni, true); sc.v = 24; sc.parti(); sc.vista = 'fine'; sc.salta(); suono('vinto'); } else sc.vista = 'fine';
  b = null; const t = passo(q) + 1;
  ui.innerHTML = `<div class="sch fine"><h2>${vinto ? 'Porto Sole!' : 'Il treno si è fermato'}</h2><p>${vinto ? 'La neve finisce. Qualcuno apre un finestrino, poi tutti gli altri. Il sole scalda ancora.' : `Il gelo vi ha presi nella ${REGIONI[Math.min(2, q.regione)].nome}, tappa ${t} di 12. Il prossimo treno saprà cosa aspettarsi.`}</p><div class="num">${vinto ? `<div><b>${salvi}</b>persone in salvo${nuovo ? ', record!' : ''}</div>` : `<div><b>${t} / 12</b>tappe</div>`}<div><b>${q.uccisi}</b>nemici abbattuti</div><div><b>${q.persi}</b>dispersi nella neve</div></div><div class="riga"><button class="big" id="anc">${vinto ? 'Un altro viaggio' : 'Riprova subito'}</button><button class="sec" id="tit">Titolo</button></div></div>`;
  su('#anc', () => { suono('fischio'); p = nuovaPartita(mem.scelta, (Date.now() ^ (Math.random() * 1e9)) >>> 0); sc.fx.pulisci(); parti(); }); su('#tit', () => { suono('tocco'); titolo(); });
}
function metti(v: boolean) {
  if (v === pausa || (v && modo !== 'gioco')) return; pausa = v; silenzia(v); ui.querySelector('.pau')?.remove(); if (!v) return; mira = null; dito = -1;
  const d = document.createElement('div'); d.className = 'sch pau'; d.innerHTML = `<h2>In sosta</h2><label>Musica <input id="mu" type="range" min="0" max="1" step="0.05" value="${mem.mus}"></label><label>Effetti <input id="ef" type="range" min="0" max="1" step="0.05" value="${mem.fx}"></label><label>Scosse dello schermo <input id="sco" type="checkbox" style="width:30px" ${mem.tremito ? 'checked' : ''}></label><div class="riga"><button class="big" id="ri">Riparti</button><button class="sec" id="es">Torna al titolo</button></div>`; ui.append(d);
  $('#mu').addEventListener('input', (e) => { audio.mus = mem.mus = +(e.target as HTMLInputElement).value; volumi(); salva(); }); $('#ef').addEventListener('input', (e) => { audio.fx = mem.fx = +(e.target as HTMLInputElement).value; volumi(); salva(); }); $('#sco').addEventListener('change', (e) => { sc.tremito = mem.tremito = (e.target as HTMLInputElement).checked; salva(); });
  su('#ri', () => metti(false)); su('#es', () => { metti(false); titolo(); });
}

/* ---------- comandi ---------- */
const punta = () => { const q = sc.puntaTerra(ditoXY[0], ditoXY[1]); mira = q ? { x: Math.max(-40, Math.min(40, q.x)), z: Math.max(-24, Math.min(16, q.z)) } : null; };
tela.addEventListener('pointerdown', (e) => { avvia(); if (modo !== 'gioco' || pausa) return; const i = sc.vagoneSotto(e.clientX, e.clientY); if (i >= 0 && b && i !== b.cap.a) return vai(i); if (dito >= 0) return; dito = e.pointerId; ditoXY = [e.clientX, e.clientY]; try { tela.setPointerCapture(e.pointerId); } catch { /* dito già alzato */ } punta(); if (mira) visto('mira'); });
tela.addEventListener('pointermove', (e) => { if (e.pointerId === dito) ditoXY = [e.clientX, e.clientY]; });
for (const k of ['pointerup', 'pointercancel']) addEventListener(k, (e) => { if ((e as PointerEvent).pointerId === dito) { dito = -1; mira = null; } });
addEventListener('contextmenu', (e) => e.preventDefault());
addEventListener('keydown', (e) => { if (e.repeat) return; if (e.key === 'Escape' || e.key === 'p') return metti(!pausa); if (modo !== 'gioco' || !b || pausa) return; if (e.key === 'ArrowLeft' || e.key === 'a') vai(b.cap.a + 1); else if (e.key === 'ArrowRight' || e.key === 'd') vai(b.cap.a - 1); else if (e.key === ' ') { e.preventDefault(); suprema(); } else if (e.key === 'Shift' || e.key === 's') frena(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (modo === 'gioco') metti(true); else silenzia(true); } else if (!pausa) silenzia(false); });

/* ---------- ciclo ---------- */
let prima = performance.now(), resto = 0;
function giro(ora: number) {
  requestAnimationFrame(giro); const vero = Math.min(0.05, (ora - prima) / 1000); sc.misuraTempo(ora - prima); prima = ora; if (pausa) return; passoGioco(vero);
}
function passoGioco(vero: number) {
  let dt = vero; if (fermo > 0) { fermo -= vero; dt = 0; } else if (lento > 0) { lento -= vero; dt *= 0.36; }
  if (b && (modo === 'gioco' || modo === 'arrivo')) {
    if (dito >= 0) punta(); resto += dt; const H = 1 / 60; let n = 0; while (resto >= H && n++ < 4) { resto -= H; b.aggiorna(H, { mira }); for (const e of b.ev.splice(0)) evento(e); } if (n > 4) resto = 0;
    aggiornaHud(); consigli(); const cal = Math.min(1, b.n.length / 9); if (modo === 'gioco') audio.intensita += ((b.boss ? 1 : 0.35 + cal * 0.6) - audio.intensita) * vero;
  }
  if (avT > 0) { avT -= vero; if (avT <= 0) { avP = 0; ui.querySelector('.avviso')?.classList.remove('si'); } }
  if (attesa > 0) { attesa -= vero; if (attesa <= 0) { if (modo === 'arrivo') dopoBattaglia(); else if (modo === 'stazione') stazione(); } }
  audio.velocita = sc.v / 24; sc.disegna(dt, b, mira);
}
titolo(); requestAnimationFrame(giro);
if (import.meta.env.MODE !== 'pagina' && 'serviceWorker' in navigator && import.meta.env.PROD) navigator.serviceWorker.register('./sw.js').catch(() => {});
if (import.meta.env.DEV) Object.assign(window, { G: { sc, get b() { return b; }, get p() { return p; }, get modo() { return modo; }, mem, parti: (q: Partita) => { p = q; parti(); }, fine, passo: passoGioco, set pausa(v: boolean) { pausa = v; } } });
