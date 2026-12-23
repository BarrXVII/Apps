import '@fontsource/press-start-2p/latin-400.css';
import '@fontsource/jersey-15/latin-400.css';
import './styles.css';
import { ABILITY, ELEM, FIGHTERS, defOf, type FighterId } from './game/fighters';
import { ARENAS, arenaOf, type ArenaId } from './game/arenas';
import { Partita, type Esito, type Scelte } from './game/partita';
import type { Mods } from './game/fight';
import type { ClipId } from './anim/poses';
import { caricaFx } from './render/pix';
import { avvia } from './render/squadra';
import { ritratto, viso } from './render/pixbody';
import { thumb } from './render/scenery';
import { clic, musica, sveglia, volumi, zitto } from './core/audio';
import { COLORI, haColore, sal, salva } from './core/save';
import { gamepads, tasti, tocco } from './core/input';
import { VERSIONE, hostGame, joinGame, type Link, type Msg, type Regole } from './net/link';

const cv = document.getElementById('gioco') as HTMLCanvasElement, box = document.getElementById('lotta')!, ui = document.getElementById('ui')!;
let P: Partita | null = null, indietro: () => void = () => {};
const seme = () => (Math.random() * 1e9) | 0;
const caso = <T>(a: readonly T[]) => a[Math.floor(Math.random() * a.length)];
const aperti = () => FIGHTERS.filter((f) => f.id !== 'azrak' || sal.azrak);
const LIVELLI = [['Facile', 0.22], ['Normale', 0.48], ['Difficile', 0.74], ['Furia', 1]] as const;
const $ = <T extends HTMLElement>(s: string, r: ParentNode = ui) => r.querySelector<T>(s)!;
volumi(sal.volFx, sal.volMus);

// ------------------------------------------------------------------ pagine
type Azioni = Record<string, (b: HTMLElement) => void>;
let smonta: () => void = () => {};
function pagina(cls: string, html: string, az: Azioni, torna?: () => void) {
  smonta(); smonta = () => {}; ui.className = cls; ui.innerHTML = html; indietro = torna ?? (() => {});
  ui.onclick = (e) => { const b = (e.target as HTMLElement).closest<HTMLElement>('[data-a]'); if (!b || b.hasAttribute('disabled')) return; const a = b.dataset.a!; if (a === 'torna') { clic('no'); indietro(); return; } if (az[a]) { clic(b.dataset.s as 'ok' ?? 'tic'); az[a](b); } };
  const p = ui.querySelector<HTMLElement>('[autofocus]'); p?.focus({ preventScroll: true });
}
const testa = (t: string, extra = '') => `<header><button class="ind" data-a="torna" aria-label="Indietro"><i></i></button><h2>${t}</h2>${extra}</header>`;
function gioca(o: Scelte, fine: (e: Esito) => void, pausa: () => void) { P?.chiudi(); smonta(); smonta = () => {}; ui.innerHTML = ''; ui.className = 'vuota'; P = new Partita(cv, box, o, fine, pausa); indietro = pausa; }
/** due lottatori a caso combattono dietro al menu */
function demo() {
  if (P?.o.modo === 'demo') return; const A = FIGHTERS.filter((f) => !f.boss), a = caso(A), b = caso(A.filter((f) => f !== a)); P?.chiudi();
  P = new Partita(cv, box, { modo: 'demo', chars: [a.id, b.id], skins: [0, 0], arena: caso(ARENAS).id, seed: seme(), need: 1, time: 60, armi: true, trappole: true, mods: { energia: true } }, () => setTimeout(() => { if (P?.o.modo === 'demo') { P.chiudi(); P = null; demo(); } }, 0));
}
let avvisoT = 0;
function avviso(t: string) { let a = document.querySelector<HTMLElement>('.avviso'); if (!a) { a = document.createElement('div'); a.className = 'avviso'; document.body.append(a); } a.textContent = t; a.classList.add('su'); clearTimeout(avvisoT); avvisoT = window.setTimeout(() => a!.classList.remove('su'), 3400); }

function casa() {
  demo(); musica('menu');
  pagina('casa', `<div class="logo"><h1 data-t="FURIA">FURIA</h1><p>11 lottatori · 8 arene · un solo vincitore</p></div>
  <nav><button class="gran" data-a="off" data-s="ok"><b>Gioca offline</b><span>Da solo o in due qui</span></button><button class="gran blu" data-a="on" data-s="ok"><b>Gioca online</b><span>Con un amico, col codice</span></button>
  <div class="riga"><button data-a="sfide">Sfide</button><button data-a="aiuto">Comandi</button><button data-a="opz">Opzioni</button></div></nav>`,
  { off: modi, on: online, sfide, aiuto: () => aiuto(casa), opz: () => opzioni(casa) });
}
const volto = (id: FighterId, s = 0, w = 116, h = 62, dir = 1, vis = 66, sotto = 27) => viso(id, s, w, h, dir, vis, sotto);
function modi() {
  demo(); musica('menu');
  const M: [string, string, string, FighterId][] = [['scontro', 'Scontro', 'Scegli tu, l’avversario e l’arena', 'kael'], ['torneo', 'Torneo', 'Sei lotte e un boss in fondo', 'toro'], ['soprav', 'Sopravvivenza', sal.record ? `Una vita sola. Record: ${sal.record}` : 'Una vita sola, avversari infiniti', 'nyx'], ['due', 'In due qui', 'Tastiera o gamepad', 'kenji'], ['allena', 'Allenamento', 'Prova ogni mossa', 'oryn']];
  pagina('modi', `${testa('Gioca offline')}<div class="carte">${M.map(([k, n, d, f]) => `<button class="carta" data-a="${k}" data-s="ok" style="--c1:${ELEM[defOf(f).elem][1]};--c2:${ELEM[defOf(f).elem][2]}"><i data-f="${f}"></i><b>${n}</b><span>${d}</span></button>`).join('')}</div>`,
  { scontro: () => scelta('cpu'), torneo: () => scelta('torneo'), soprav: () => scelta('soprav'), due: () => scelta('due'), allena: () => scelta('allena') }, casa);
  ui.querySelectorAll<HTMLElement>('[data-f]').forEach((i) => i.append(volto(i.dataset.f as FighterId, 0, 120, 92, 1, 74, 58)));
}

// ------------------------------------------------------------------ figura animata
const fot = new Map<string, HTMLCanvasElement>();
const FW = 112, FH = 116;
function fotogramma(id: FighterId, s: number, c: ClipId | 'idle', t: number, dir: number) { const k = `${id}${s}${c}${t}${dir}`; let v = fot.get(k); if (!v) { if (fot.size > 260) fot.clear(); fot.set(k, (v = ritratto(id, s, FW, FH, 0.46, c, t, -112, dir, 0, true))); } return v; }
class Figura {
  c: HTMLCanvasElement; private x: CanvasRenderingContext2D; private id: FighterId | null = null; private s = 0; private t0 = 0; private raf = 0; private ult = '';
  constructor(box: HTMLElement, private dir: 1 | -1) { this.c = document.createElement('canvas'); this.c.width = FW; this.c.height = FH; this.x = this.c.getContext('2d')!; box.append(this.c); this.raf = requestAnimationFrame(this.giro); }
  mostra(id: FighterId | null, s = 0) { if (id === this.id && s === this.s) return; this.id = id; this.s = s; this.t0 = performance.now(); this.ult = ''; }
  private giro = () => {
    this.raf = requestAnimationFrame(this.giro); const n = Math.floor((performance.now() - this.t0) / 83); // 12 pose al secondo, come uno sprite
    let k = 'caso' + (n >> 1) % 2; if (this.id) { const d = defOf(this.id), a = ABILITY[d.s1].clip, f = n * 5; k = f < 46 ? `${a}|${f}` : f < 60 ? `${a}|46` : `idle|${((n * 5) % 120) - ((n * 5) % 10)}`; }
    if (k === this.ult) return; this.ult = k; this.x.clearRect(0, 0, FW, FH);
    if (!this.id) { this.x.fillStyle = '#ffe26b'; this.x.font = '48px "Press Start 2P"'; this.x.textAlign = 'center'; this.x.fillText('?', FW / 2 + 3, FH / 2 + 26); return; }
    const [c, t] = k.split('|'); this.x.drawImage(fotogramma(this.id, this.s, c as ClipId, Number(t), this.dir), 0, 0);
  };
  via() { cancelAnimationFrame(this.raf); }
}

// ------------------------------------------------------------------ scelta del lottatore
type Giro = 'cpu' | 'torneo' | 'soprav' | 'due' | 'allena';
const sceltaDi = { tu: sal.tu, tuS: sal.tuS, lui: sal.lui, luiS: 0 };
const mosse = (id: FighterId | 'caso') => { if (id === 'caso') return '<h3>A caso</h3><p class="tit">Una sorpresa</p>'; const d = defOf(id); return `<h3>${d.name}</h3><p class="tit">${d.title}</p><ul><li><b>${ABILITY[d.s1].name}</b>${ABILITY[d.s1].desc}</li><li><b>${ABILITY[d.s2].name}</b>${ABILITY[d.s2].desc}</li><li class="sup"><b>${d.supName}</b>Mossa suprema, a energia piena.</li></ul>`; };
function scelta(g: Giro) {
  const duo = g === 'cpu' || g === 'due' || g === 'allena', A = FIGHTERS, st = sceltaDi; let lato = 0;
  if (!aperti().some((f) => f.id === st.tu)) st.tu = 'kael';
  const TIT: Record<Giro, string> = { cpu: 'Scegli i lottatori', torneo: 'Torneo: scegli chi sei', soprav: 'Sopravvivenza: scegli chi sei', due: 'Due giocatori', allena: 'Allenamento' };
  pagina('scelta' + (duo ? '' : ' uno'), `${testa(TIT[g], `<button class="ok" data-a="avanti" data-s="ok">Avanti</button>`)}
  <div class="tre"><section class="pan p0" data-a="l0"><em>${g === 'due' ? 'Giocatore 1' : 'Tu'}</em><div class="fig"></div><div class="col"></div><div class="info"></div></section>
  <div class="griglia">${A.map((f) => { const no = f.id === 'azrak' && !sal.azrak; return `<button data-a="ch" data-id="${f.id}" ${no ? 'class="no"' : ''} style="--c1:${ELEM[f.elem][1]};--c2:${ELEM[f.elem][2]}"><i></i><span>${no ? '???' : f.name}</span></button>`; }).join('')}<button data-a="ch" data-id="caso" style="--c1:#ffe26b;--c2:#6b4a10"><i class="q">?</i><span>A caso</span></button></div>
  ${duo ? `<section class="pan p1" data-a="l1"><em>${g === 'due' ? 'Giocatore 2' : 'Avversario'}</em><div class="fig"></div><div class="col"></div><div class="info"></div></section>` : `<section class="pan testo"><em>${g === 'torneo' ? 'Come funziona' : 'Come funziona'}</em><p>${g === 'torneo' ? 'Sei avversari, sempre più forti. L’ultimo è <b>Azrak, Re del Vuoto</b>: se lo batti, diventa tuo.' : 'Hai una sola vita. Dopo ogni vittoria recuperi un quarto della salute e arriva qualcuno di più forte.'}</p><p>${g === 'torneo' ? (sal.tornei ? `Tornei vinti: <b>${sal.tornei}</b>` : 'Se perdi puoi ritentare la stessa lotta.') : `Record: <b>${sal.record}</b> avversari`}</p><div class="diff"></div></section>`}</div>`,
  {
    l0: () => { lato = 0; segna(); }, l1: () => { lato = 1; segna(); },
    ch: (b) => { const id = b.dataset.id as FighterId | 'caso'; if (id === 'azrak' && !sal.azrak) { clic('no'); avviso('Azrak si sblocca vincendo il Torneo.'); return; } if (lato === 0) { st.tu = id === 'caso' ? caso(aperti()).id : id; st.tuS = 0; if (duo && !scelto) { scelto = true; lato = 1; } } else { st.lui = id; st.luiS = 0; } segna(); },
    col: (b) => { const [l, i] = b.dataset.c!.split('').map(Number), id = l ? st.lui : st.tu; if (id === 'caso') return; if (!haColore(id, i) && !(l === 1 && g !== 'due')) { clic('no'); avviso(`Vinci ${COLORI[i]} lotte con ${defOf(id).name} per questo colore (ne hai ${sal.vinte[id] ?? 0}).`); return; } if (l) st.luiS = i; else st.tuS = i; segna(); },
    dif: (b) => { sal.diff = Number(b.dataset.i); salva(); segna(); },
    avanti: () => { sal.tu = st.tu; sal.tuS = st.tuS; sal.lui = st.lui; salva(); if (duo) arena(g); else if (g === 'torneo') torneo(); else sopravvivenza(); },
  }, modi);
  let scelto = false; ui.querySelectorAll<HTMLElement>('.griglia [data-id]').forEach((b) => { if (b.dataset.id !== 'caso') $('i', b).append(volto(b.dataset.id as FighterId)); });
  const F = [...ui.querySelectorAll<HTMLElement>('.fig')].map((b, i) => new Figura(b, i ? -1 : 1)); smonta = () => F.forEach((f) => f.via());
  const segna = () => {
    [st.tu, st.lui].forEach((id, i) => { const p = ui.querySelector<HTMLElement>('.p' + i); if (!p) return; p.classList.toggle('su', duo && lato === i); F[i]?.mostra(id === 'caso' ? null : id, i ? st.luiS : st.tuS); $('.info', p).innerHTML = mosse(id); p.style.setProperty('--c1', id === 'caso' ? '#ffe26b' : ELEM[defOf(id).elem][1]); p.style.setProperty('--c2', id === 'caso' ? '#6b4a10' : ELEM[defOf(id).elem][2]); $('.col', p).innerHTML = id === 'caso' ? '' : [0, 1, 2].map((n) => `<button data-a="col" data-c="${i}${n}" class="${(i ? st.luiS : st.tuS) === n ? 'su' : ''} ${haColore(id, n) || (i === 1 && g !== 'due') ? '' : 'no'}" aria-label="Colore ${n + 1}">${n + 1}</button>`).join(''); });
    ui.querySelectorAll<HTMLElement>('.griglia [data-id]').forEach((b) => { b.classList.toggle('t0', b.dataset.id === st.tu); b.classList.toggle('t1', duo && b.dataset.id === st.lui); });
    const d = ui.querySelector('.diff'); if (d) d.innerHTML = LIVELLI.map(([n], i) => `<button data-a="dif" data-i="${i}" class="${sal.diff === i ? 'su' : ''}">${n}</button>`).join('');
  };
  segna();
}

// ------------------------------------------------------------------ arena e regole
const MODS: [keyof Mods, string, string][] = [['luna', 'Luna', 'Salti altissimi'], ['energia', 'Energia', 'Si ricarica da sola'], ['turbo', 'Turbo', 'Tutto più veloce'], ['testone', 'Testoni', 'Teste enormi'], ['mortale', 'Mortale', 'Danni doppi']];
const mods: Mods = {}; const mini = new Map<ArenaId, HTMLCanvasElement>();
/** scelta dell'arena e delle regole; la usa anche la sala online */
function regoleHtml(diff: boolean) {
  const g = (k: string, v: [string, unknown][], ora: unknown) => v.map(([n, x]) => `<button data-a="r" data-k="${k}" data-v='${JSON.stringify(x)}' class="${x === ora ? 'su' : ''}">${n}</button>`).join('');
  return `${diff ? `<label>Difficoltà</label><div class="seg">${g('diff', LIVELLI.map(([n], i) => [n, i]), sal.diff)}</div>` : ''}<label>Round da vincere</label><div class="seg">${g('need', [['1', 1], ['2', 2], ['3', 3]], sal.need)}</div><label>Tempo</label><div class="seg">${g('time', [['60', 60], ['90', 90], ['150', 150]], sal.time)}</div><label>Armi che cadono</label><div class="seg">${g('armi', [['Sì', true], ['No', false]], sal.armi)}</div><label>Trappole dell’arena</label><div class="seg">${g('trappole', [['Sì', true], ['No', false]], sal.trappole)}</div><label>Regole pazze</label><div class="seg mod">${MODS.map(([k, n, d]) => `<button data-a="m" data-k="${k}" title="${d}" class="${mods[k] ? 'su' : ''}">${n}</button>`).join('')}</div>`;
}
function regolaClic(b: HTMLElement) { (sal as unknown as Record<string, unknown>)[b.dataset.k!] = JSON.parse(b.dataset.v!); salva(); }
const miniature = () => { let i = 0; const l = [...ui.querySelectorAll<HTMLElement>('.arene [data-id]')], fa = () => { const b = l[i++]; if (!b || !b.isConnected) return; const id = b.dataset.id as ArenaId; let c = mini.get(id); if (!c && id in Object.fromEntries(ARENAS.map((a) => [a.id, 1]))) mini.set(id, (c = thumb(id, 190, 96))); if (c) $('i', b).append(c); setTimeout(fa, 0); }; fa(); };
const areneHtml = () => `<div class="arene">${ARENAS.map((a) => `<button data-a="ar" data-id="${a.id}"><i></i><b>${a.name}</b><span>${a.note}</span></button>`).join('')}</div>`;
const segnaArena = () => ui.querySelectorAll<HTMLElement>('.arene [data-id]').forEach((b) => b.classList.toggle('su', b.dataset.id === sal.arena));
function arena(g: Giro) {
  if (!ARENAS.some((a) => a.id === sal.arena)) sal.arena = 'tetti';
  const rif = () => { $('.regole').innerHTML = regoleHtml(g === 'cpu'); };
  pagina('arena', `${testa('Scegli l’arena', '<button data-a="casoA">A caso</button><button class="ok" data-a="via" data-s="via">Combatti!</button>')}<div class="due">${areneHtml()}<div class="regole"></div></div>`, {
    ar: (b) => { sal.arena = b.dataset.id!; salva(); segnaArena(); }, casoA: () => { sal.arena = caso(ARENAS).id; salva(); segnaArena(); $('.arene .su').scrollIntoView({ block: 'nearest' }); }, r: (b) => { regolaClic(b); rif(); }, m: (b) => { const k = b.dataset.k as keyof Mods; mods[k] = !mods[k]; rif(); }, via: () => scontro(g),
  }, () => scelta(g)); rif(); segnaArena(); miniature();
}
function scontro(g: Giro, rivincita?: Scelte) {
  const st = sceltaDi, lui = st.lui === 'caso' ? caso(aperti().filter((f) => f.id !== st.tu)).id : st.lui, s2 = lui === st.tu && st.luiS === st.tuS ? (st.tuS + 1) % 3 : st.luiS;
  const o: Scelte = rivincita ? { ...rivincita, seed: seme() } : { modo: g === 'due' ? 'due' : g === 'allena' ? 'allena' : 'cpu', chars: [st.tu, lui], skins: [st.tuS, s2], arena: sal.arena as ArenaId, seed: seme(), need: g === 'allena' ? 1 : sal.need, time: sal.time, armi: sal.armi && g !== 'allena', trappole: sal.trappole && g !== 'allena', mods: { ...mods }, liv: LIVELLI[sal.diff][1] };
  gioca(o, (e) => risultato(e, o, { bis: () => scontro(g, o), cambia: () => scelta(g) }), () => pausa(() => scelta(g), g === 'allena'));
}

// ------------------------------------------------------------------ pausa, risultato
function velo(cls: string, html: string, az: Azioni, torna: () => void) { pagina('velo ' + cls, html, az, torna); }
function pausa(esci: () => void, allena = false) {
  if (!P || P.o.modo === 'demo') return; const on = P.o.modo === 'online'; P.pausa = true; if (!on) zitto(true);
  const via = () => { zitto(false); sveglia(); if (P) P.pausa = false; ui.innerHTML = ''; ui.className = 'vuota'; indietro = () => pausa(esci, allena); }, d = P.f.defs[P.o.me ?? 0];
  const man = () => `<label>Il manichino</label><div class="seg">${(['fermo', 'para', 'attacca'] as const).map((k) => `<button data-a="man" data-k="${k}" class="${P!.manichino === k ? 'su' : ''}">${{ fermo: 'Sta fermo', para: 'Para', attacca: 'Attacca' }[k]}</button>`).join('')}</div>`;
  velo('ferma', `<div class="box"><h2>${on ? 'Menu' : 'Pausa'}</h2>${on ? '<p class="pic">La lotta online non si ferma.</p>' : ''}<div class="corpo"><div class="azioni"><button class="ok" data-a="via">${on ? 'Torna alla lotta' : 'Riprendi'}</button><button data-a="opz">Opzioni</button><button class="rosso" data-a="esci" data-s="no">Esci dalla lotta</button><div class="man">${allena ? man() : ''}</div></div><div class="lista">${comandiHtml(d.id)}</div></div></div>`,
  { via, opz: () => opzioni(() => pausa(esci, allena)), esci: () => { zitto(false); esci(); }, man: (b) => { P!.manichino = b.dataset.k as 'fermo'; ui.querySelector('.man')!.innerHTML = man(); } }, via);
}
/** segna vittorie, colori e sfide; restituisce le novità da festeggiare */
function premi(e: Esito, o: Scelte): string[] {
  const n: string[] = [], me = o.me ?? 0, id = o.chars[me], S = (k: string) => { if (!sal.sfide.includes(k)) { sal.sfide.push(k); n.push(`Sfida riuscita: ${SFIDE.find((s) => s[0] === k)![1]}`); } };
  if (o.modo === 'allena' || o.modo === 'due') return n; sal.lotte++;
  if (e.best >= 8) S('combo'); if (e.parate >= 3) S('parate');
  if (e.win === me) {
    const v = (sal.vinte[id] = (sal.vinte[id] ?? 0) + 1); COLORI.forEach((c, i) => { if (i && v === c) n.push(`Nuovo colore per ${defOf(id).name}`); });
    S('prima'); if (e.intatto) S('intatto'); if (e.suprema) S('suprema'); if (e.hpK > 0 && e.hpK < 0.1) S('filo'); if (o.modo === 'online') S('online'); if (o.modo === 'cpu' && (o.liv ?? 0) >= 1) S('furia'); if (FIGHTERS.filter((f) => !f.boss).every((f) => sal.vinte[f.id])) S('tutti');
  }
  salva(); return n;
}
function risultato(e: Esito, o: Scelte, az: { bis: () => void; cambia: () => void; bisT?: string; cambiaT?: string; titolo?: string; sotto?: string }) {
  const n = premi(e, o), me = o.me ?? 0, w = e.win, T = w < 0 ? 'Parità' : o.modo === 'due' || o.modo === 'allena' ? `Vince ${defOf(o.chars[w as 0]).name}` : w === me ? 'Vittoria!' : 'Sconfitta', perso = w >= 0 && w !== me && o.modo !== 'due';
  velo('ris' + (perso ? ' perso' : ''), `<div class="box"><h1>${az.titolo ?? T}</h1><p>${az.sotto ?? (w >= 0 ? `${defOf(o.chars[w as 0]).name}: “${defOf(o.chars[w as 0]).bio}”` : 'Nessuno dei due è caduto.')}</p><div class="dati"><span><b>${e.best}</b>combo migliore</span><span><b>${e.parate}</b>parate perfette</span><span><b>${Math.round(e.hpK * 100)}%</b>vita rimasta</span></div>${n.length ? `<div class="novita">${n.map((x) => `<i>${x}</i>`).join('')}</div>` : ''}<div class="riga"><button class="ok" data-a="bis" data-s="via">${az.bisT ?? 'Rivincita'}</button><button data-a="cambia">${az.cambiaT ?? 'Cambia lottatori'}</button><button data-a="casa">Menu</button></div></div>`,
  { bis: az.bis, cambia: az.cambia, casa: () => { lascia(); casa(); } }, () => { lascia(); casa(); }); if (n.length) setTimeout(() => clic('apri'), 700);
}

// ------------------------------------------------------------------ torneo e sopravvivenza
const mescola = <T>(a: T[]) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
function torneo() {
  const tu = sceltaDi.tu, tuS = sceltaDi.tuS, fila = mescola(FIGHTERS.filter((f) => !f.boss && f.id !== tu)).slice(0, 5).map((f) => f.id); fila.push('azrak'); const ar = mescola(ARENAS.filter((a) => a.id !== 'vuoto').map((a) => a.id)); let k = 0;
  const tab = () => { demo(); musica('menu');
    pagina('tabellone', `${testa(`Torneo · lotta ${k + 1} di 6`, '<button class="ok" data-a="via" data-s="via">Combatti!</button>')}<div class="scala">${fila.map((f, i) => `<div class="${i < k ? 'vinto' : i === k ? 'ora' : ''}" style="--c1:${ELEM[defOf(f).elem][1]};--c2:${ELEM[defOf(f).elem][2]}"><i data-f="${f}"></i><b>${i <= k || f !== 'azrak' ? defOf(f).name : '???'}</b><span>${i < k ? 'battuto' : i === k ? 'adesso' : i === 5 ? 'finale' : ''}</span></div>`).join('')}</div><p class="contro">${defOf(tu).name} contro <b>${defOf(fila[k]).name}</b>, ${defOf(fila[k]).title}. Si combatte in: ${arenaOf(k === 5 ? 'vuoto' : ar[k]).name}.</p>`, { via }, () => scelta('torneo'));
    ui.querySelectorAll<HTMLElement>('[data-f]').forEach((i) => i.append(volto(i.dataset.f as FighterId, 0, 56, 62, -1, 56))); };
  const via = () => { const o: Scelte = { modo: 'cpu', chars: [tu, fila[k]], skins: [tuS, tu === fila[k] ? (tuS + 1) % 3 : 0], arena: k === 5 ? 'vuoto' : ar[k], seed: seme(), need: 2, time: 90, armi: true, trappole: true, mods: {}, liv: Math.min(1, LIVELLI[sal.diff][1] - 0.12 + k * 0.07), mul1: k === 5 ? 1.05 : 1 };
    gioca(o, (e) => {
      if (e.win !== 0) return risultato(e, o, { bis: via, cambia: () => scelta('torneo'), bisT: 'Ritenta', cambiaT: 'Lascia il torneo' });
      if (++k < 6) return risultato(e, o, { bis: tab, cambia: () => scelta('torneo'), bisT: 'Prossima lotta', cambiaT: 'Lascia il torneo' });
      const nuovo = !sal.azrak; sal.azrak = true; sal.tornei++; if (!sal.sfide.includes('torneo')) sal.sfide.push('torneo'); salva(); risultato(e, o, { bis: () => scelta('torneo'), cambia: modi, bisT: 'Nuovo torneo', cambiaT: 'Altre modalità', titolo: 'Campione!', sotto: nuovo ? 'Azrak è caduto. Adesso puoi giocare con lui.' : `Hai vinto ${sal.tornei} tornei.` });
    }, () => pausa(() => scelta('torneo'))); };
  tab();
}
function sopravvivenza() {
  const tu = sceltaDi.tu, tuS = sceltaDi.tuS; let n = 0, hp = defOf(tu).hp, ultimo: FighterId = tu;
  const via = () => { const l = caso(FIGHTERS.filter((f) => f.id !== ultimo && f.id !== tu && (!f.boss || n >= 9))).id; ultimo = l;
    const o: Scelte = { modo: 'cpu', chars: [tu, l], skins: [tuS, n % 3], arena: caso(ARENAS).id, seed: seme(), need: 1, time: 90, armi: true, trappole: true, mods: {}, liv: Math.min(1, LIVELLI[sal.diff][1] * 0.7 + n * 0.05), mul1: 0.8 + Math.min(0.5, n * 0.04), hp0: hp, nota: `Avversario ${n + 1}` };
    gioca(o, (e) => {
      if (e.win === 0) { n++; hp = Math.min(defOf(tu).hp, e.hp + defOf(tu).hp * 0.25); if (n >= 5 && !sal.sfide.includes('soprav')) sal.sfide.push('soprav'); if (n > sal.record) sal.record = n; salva(); return risultato(e, o, { bis: via, cambia: () => scelta('soprav'), bisT: 'Avanti il prossimo', cambiaT: 'Basta così', titolo: `${n} battut${n === 1 ? 'o' : 'i'}!`, sotto: `Recuperi un po’ di vita: riparti dal ${Math.round((hp / defOf(tu).hp) * 100)}%.` }); }
      risultato(e, o, { bis: () => { n = 0; hp = defOf(tu).hp; via(); }, cambia: () => scelta('soprav'), bisT: 'Ricomincia', titolo: 'Finita', sotto: `Ne hai battuti ${n}. Record: ${sal.record}.` });
    }, () => pausa(() => scelta('soprav'))); };
  via();
}

// ------------------------------------------------------------------ sfide, comandi, opzioni
const SFIDE: [string, string, string][] = [['prima', 'Primo sangue', 'Vinci una lotta'], ['combo', 'Inarrestabile', 'Fai una combo da 8 colpi'], ['parate', 'Muro', '3 parate perfette in una lotta'], ['suprema', 'Gran finale', 'Chiudi una lotta con la suprema'], ['intatto', 'Intoccabile', 'Vinci senza subire danni'], ['filo', 'Per un pelo', 'Vinci con meno del 10% di vita'], ['torneo', 'Campione', 'Vinci il Torneo e batti Azrak'], ['soprav', 'Duro a morire', 'Batti 5 avversari in Sopravvivenza'], ['furia', 'Furia pura', 'Vinci a difficoltà Furia'], ['tutti', 'Maestro', 'Vinci con tutti e dieci i lottatori'], ['online', 'Tra amici', 'Vinci una lotta online']];
function sfide() { demo(); pagina('sfide', `${testa('Sfide', `<span class="conto">${sal.sfide.length} / ${SFIDE.length}</span>`)}<div class="elenco">${SFIDE.map(([k, n, d]) => `<div class="${sal.sfide.includes(k) ? 'fatta' : ''}"><i></i><b>${n}</b><span>${d}</span></div>`).join('')}</div>`, {}, casa); }
function comandiHtml(id: FighterId) {
  const t = tocco() && !gamepads(), d = defOf(id), r = (a: string, b: string, c = '') => `<li><b>${a}</b><span>${b}</span>${c ? `<small>${c}</small>` : ''}</li>`;
  return `<ul class="com">${t ? r('Leva', 'Muoviti; giù ti abbassi, su salti') + r('Leva due volte', 'Scatto in avanti o balzo indietro') : r('WASD o frecce', 'Muoviti, abbassati, salta') + r('Maiusc', 'Scatto (o due tocchi avanti)')}${r(t ? 'Pugno, Calcio' : 'F / J · G / K', 'Colpi; premi di seguito per una combo di tre')}${r('Giù + colpo', 'Montante o spazzata')}${r(t ? 'Para' : 'R / I', 'Parata; appena prima del colpo è perfetta e stordisce')}${r((t ? 'Magia' : 'H / L'), ABILITY[d.s1].name, ABILITY[d.s1].desc)}${r('Giù + ' + (t ? 'Magia' : 'H / L'), ABILITY[d.s2].name, ABILITY[d.s2].desc)}${r(t ? 'Furia' : 'T / O', d.supName, 'A energia piena: la mossa suprema')}</ul>`;
}
function aiuto(torna: () => void) {
  pagina('aiuto', `${testa('Comandi')}<div class="lista">${comandiHtml(sal.tu)}<p>${tocco() ? 'Puoi collegare anche un gamepad.' : '<b>In due sulla stessa tastiera:</b> il primo usa WASD con F G H R T, il secondo le frecce con J K L I O.'} Gamepad: X pugno, Y calcio, B magia, A salto, R1 parata, R2 suprema, L2 scatto.</p><p>I colpi dati e presi riempiono l’energia. La barra piccola accanto è la guardia: se finisce, resti stordito. Le armi a terra si raccolgono passandoci sopra.</p></div>`, {}, torna);
}
function opzioni(torna: () => void) {
  const S = (k: string, n: string, v: [string, unknown][]) => `<div class="voce"><label>${n}</label><div class="seg">${v.map(([t, x]) => `<button data-a="o" data-k="${k}" data-v='${JSON.stringify(x)}' class="${(sal as unknown as Record<string, unknown>)[k] === x ? 'su' : ''}">${t}</button>`).join('')}</div></div>`;
  const corpo = () => S('volFx', 'Effetti sonori', [['Muto', 0], ['Basso', 0.4], ['Medio', 0.8], ['Alto', 1]]) + S('volMus', 'Musica', [['Muta', 0], ['Bassa', 0.25], ['Media', 0.5], ['Alta', 0.9]]) + S('scossa', 'Scossa dello schermo', [['No', 0], ['Poca', 0.5], ['Piena', 1]]) + S('lampi', 'Lampi di luce', [['Sì', true], ['No', false]]) + S('replay', 'Replay del colpo finale', [['Sì', true], ['No', false]]) + (tocco() ? S('grandi', 'Tasti sullo schermo', [['Piccoli', 0.85], ['Normali', 1], ['Grandi', 1.15]]) + S('mancino', 'Leva', [['A sinistra', false], ['A destra', true]]) : '') + '<p class="crediti">Effetti in pixel art: Sprite Fusion (Hugo Duprez) e Patch, licenza MIT. <a href="./licenza-pixelfx.txt" target="_blank" rel="noopener">Testo della licenza</a></p>';
  pagina('opzioni' + (P && P.o.modo !== 'demo' ? ' velo' : ''), `${testa('Opzioni')}<div class="lista voci">${corpo()}</div>`, { o: (b) => { (sal as unknown as Record<string, unknown>)[b.dataset.k!] = JSON.parse(b.dataset.v!); salva(); volumi(sal.volFx, sal.volMus); if (P) { P.stage.gusti.scossa = sal.scossa; P.stage.gusti.lampi = sal.lampi; } $('.voci').innerHTML = corpo(); } }, torna);
}

// ------------------------------------------------------------------ online
let link: Link | null = null, annulla: (() => void) | null = null, ospite = false;
interface Io { ch: FighterId; sk: number; p: boolean }
let io: Io = { ch: sal.tu, sk: sal.tuS, p: false }, lui: Io | null = null, reg: Regole | null = null, partita = 0, rifai: () => void = () => {}, inLotta = false, ultimoVia: Extract<Msg, { t: 'via' }> | null = null;
function lascia() { annulla?.(); annulla = null; if (link) { const l = link; link = null; l.onClose = l.onMsg = l.onWobble = () => {}; l.close(); } lui = null; inLotta = false; document.querySelector('.rete')?.remove(); }
function online() {
  demo(); musica('menu'); lascia();
  pagina('online', `${testa('Gioca online')}<div class="due"><section><h3>Crea una partita</h3><p>Ricevi un codice di quattro lettere da mandare al tuo amico.</p><button class="ok" data-a="crea" data-s="ok">Crea</button></section><section><h3>Entra con un codice</h3><p>Scrivi le lettere che ti ha mandato.</p><form><input maxlength="4" autocapitalize="characters" autocomplete="off" autocorrect="off" spellcheck="false" placeholder="ABCD" aria-label="Codice" /><button class="ok">Entra</button></form></section></div><p class="stato"></p>`, { crea }, casa);
  const f = $('form') as unknown as HTMLFormElement, i = $<HTMLInputElement>('input'); i.oninput = () => { i.value = i.value.toUpperCase().replace(/[^A-Z]/g, ''); };
  const q = new URLSearchParams(location.search).get('codice'); if (q) i.value = q.slice(0, 4).toUpperCase();
  f.onsubmit = async (e) => { e.preventDefault(); if (i.value.length < 4) { clic('no'); $('.stato').textContent = 'Il codice ha quattro lettere.'; return; } clic('ok'); i.blur(); const b = $<HTMLButtonElement>('form button'); b.disabled = true; $('.stato').textContent = 'Mi collego…'; try { const l = await joinGame(i.value); if (!ui.classList.contains('online')) { l.close(); return; } ospite = true; collega(l); } catch (x) { if (!ui.classList.contains('online')) return; clic('no'); $('.stato').textContent = x instanceof Error ? x.message : 'Collegamento non riuscito.'; b.disabled = false; } };
}
async function crea() {
  const st = $('.stato'); st.textContent = 'Preparo la partita…'; ui.querySelectorAll('button').forEach((b) => { if (!b.classList.contains('ind')) b.disabled = true; });
  let via = false; annulla = () => { via = true; };
  try {
    const h = await hostGame((l) => { if (via) { l.close(); return; } annulla = null; ospite = false; collega(l); }, (m) => { if (!via) avviso(m); });
    if (via) { h.cancel(); return; } annulla = () => { via = true; h.cancel(); };
    const url = `${location.origin}${location.pathname}?codice=${h.code}`;
    pagina('online aspetta', `${testa('La tua partita')}<div class="codice"><p>Manda questo codice al tuo amico</p><b>${h.code}</b><button data-a="manda">Condividi il link</button><p class="pic">Aspetto che si colleghi… tieni aperta questa pagina.</p></div>`, { manda: async () => { try { if (navigator.share) await navigator.share({ title: 'Furia', text: `Ti sfido a Furia! Codice ${h.code}`, url }); else { await navigator.clipboard.writeText(url); avviso('Link copiato.'); } } catch { /* ha chiuso la finestra di condivisione */ } } }, online);
  } catch { if (!via) online(); }
}
function collega(l: Link) {
  link = l; partita = 0; ultimoVia = null; lui = null; reg = null; inLotta = false; if (!aperti().some((f) => f.id === io.ch)) io.ch = 'kael'; io.p = false;
  l.onMsg = messaggio;
  l.onWobble = (v) => { let r = document.querySelector<HTMLElement>('.rete'); if (v && !r) { r = document.createElement('div'); r.className = 'rete'; r.textContent = 'Collegamento caduto: sto riprovando…'; document.body.append(r); } if (!v) { r?.remove(); mandaIo(); if (!ospite) { link?.send({ t: 'reg', r: regole() }); if (inLotta && ultimoVia) link?.send(ultimoVia); } } };
  l.onClose = () => { document.querySelector('.rete')?.remove(); link = null; const c = inLotta || ui.classList.contains('sala') || ui.classList.contains('ris'); lascia(); if (c) { P?.chiudi(); P = null; online(); avviso('Il tuo amico è uscito.'); } };
  sala(); mandaIo(); if (!ospite) l.send({ t: 'reg', r: regole() });
}
const regole = (): Regole => ({ arena: (ARENAS.some((a) => a.id === sal.arena) ? sal.arena : 'tetti') as ArenaId, need: sal.need, time: sal.time, armi: sal.armi, trappole: sal.trappole, mods: { ...mods } });
const mandaIo = () => link?.send({ t: 'io', v: VERSIONE, ch: io.ch, sk: io.sk, p: io.p });
const buono = (id: unknown): id is FighterId => FIGHTERS.some((f) => f.id === id);
function messaggio(m: Msg) {
  switch (m.t) {
    case 'i': case 'st': if (P?.o.gara === m.p) P?.roll?.receive(m); break;
    case 'io': if (m.v !== VERSIONE) { avviso('Avete due versioni diverse del gioco: ricaricate la pagina tutti e due.'); } if (!buono(m.ch)) break; lui = { ch: m.ch, sk: [0, 1, 2].includes(m.sk) ? m.sk : 0, p: !!m.p && m.v === VERSIONE }; rifai(); parti(); break;
    case 'reg': if (ospite && m.r && ARENAS.some((a) => a.id === m.r.arena)) { reg = m.r; rifai(); } break;
    case 'via': if (ospite && m.chars.every(buono) && ultimoVia?.n !== m.n) lotta(m); break;
    case 'sala': if (inLotta) { inLotta = false; io.p = false; P?.chiudi(); P = null; sala(); mandaIo(); avviso('Il tuo amico è tornato alla sala.'); } break;
  }
}
/** chi ospita dà il via quando sono pronti tutti e due */
function parti() {
  if (ospite || !link || inLotta || !io.p || !lui?.p) return; const m: Extract<Msg, { t: 'via' }> = { t: 'via', n: ++partita, seed: seme(), chars: [io.ch, lui.ch], skins: [io.sk, lui.ch === io.ch && lui.sk === io.sk ? (lui.sk + 1) % 3 : lui.sk], r: regole() }; link.send(m); lotta(m);
}
function lotta(m: Extract<Msg, { t: 'via' }>) {
  inLotta = true; ultimoVia = m; io.p = false; if (lui) lui.p = false; rifai = () => {}; const l = link!;
  const o: Scelte = { modo: 'online', chars: m.chars, skins: m.skins, seed: m.seed, arena: m.r.arena, need: m.r.need, time: m.r.time, armi: m.r.armi, trappole: m.r.trappole, mods: m.r.mods, me: ospite ? 1 : 0, link: l, gara: m.n };
  gioca(o, (e) => { inLotta = false; risultato(e, o, { bis: () => { io.p = true; sala(); mandaIo(); parti(); }, cambia: () => { sala(); mandaIo(); }, cambiaT: 'Torna alla sala' }); }, () => pausa(() => { link?.send({ t: 'sala' }); inLotta = false; io.p = false; P?.chiudi(); P = null; sala(); mandaIo(); }));
}
function sala() {
  demo(); musica('menu');
  pagina('sala', `${testa('Sala', `<span class="conto">Codice ${link?.code ?? ''}</span><button class="ok pronto" data-a="pronto" data-s="ok">Pronto!</button>`)}<div class="tre"><section class="pan p0"><em>Tu</em><div class="fig"></div><div class="col"></div><div class="info"></div></section>
  <div class="mezzo"><div class="linguette"><button data-a="tab" data-k="l">Lottatore</button><button data-a="tab" data-k="r">Arena e regole</button></div><div class="cont"></div></div>
  <section class="pan p1"><em>Il tuo amico</em><div class="fig"></div><div class="info"></div></section></div>`, {
    tab: (b) => { tab = b.dataset.k!; cont(); }, ch: (b) => { const id = b.dataset.id as FighterId; if (id === 'azrak' && !sal.azrak) { clic('no'); avviso('Azrak si sblocca vincendo il Torneo.'); return; } io.ch = id; io.sk = 0; cambio(); },
    col: (b) => { const i = Number(b.dataset.c![1]); if (!haColore(io.ch, i)) { clic('no'); avviso(`Vinci ${COLORI[i]} lotte con ${defOf(io.ch).name} per questo colore.`); return; } io.sk = i; cambio(); },
    ar: (b) => { sal.arena = b.dataset.id!; salva(); regoleNuove(); segnaArena(); }, r: (b) => { regolaClic(b); regoleNuove(); cont(); }, m: (b) => { const k = b.dataset.k as keyof Mods; mods[k] = !mods[k]; regoleNuove(); cont(); },
    pronto: () => { io.p = !io.p; mandaIo(); segna(); parti(); },
  }, () => { lascia(); online(); });
  let tab = 'l'; const F = [...ui.querySelectorAll<HTMLElement>('.fig')].map((b, i) => new Figura(b, i ? -1 : 1)); smonta = () => { F.forEach((f) => f.via()); rifai = () => {}; };
  const cambio = () => { io.p = false; sal.tu = io.ch; sal.tuS = io.sk; salva(); mandaIo(); segna(); }, regoleNuove = () => { io.p = false; link?.send({ t: 'reg', r: regole() }); mandaIo(); segna(); };
  const cont = () => {
    const c = $('.cont'), pos = c.querySelector('.regole')?.scrollTop ?? 0;
    if (tab === 'l') { c.innerHTML = `<div class="griglia">${FIGHTERS.map((f) => `<button data-a="ch" data-id="${f.id}" class="${f.id === 'azrak' && !sal.azrak ? 'no' : ''}" style="--c1:${ELEM[f.elem][1]};--c2:${ELEM[f.elem][2]}"><i></i><span>${f.id === 'azrak' && !sal.azrak ? '???' : f.name}</span></button>`).join('')}</div>`; c.querySelectorAll<HTMLElement>('[data-id]').forEach((b) => $('i', b).append(volto(b.dataset.id as FighterId))); }
    else if (ospite) { const r = reg; c.innerHTML = r ? `<div class="regole letta"><p>Le regole le sceglie chi ha creato la partita.</p><h3>${arenaOf(r.arena).name}</h3><p>${arenaOf(r.arena).note}</p><p>${r.need} round da vincere · ${r.time} secondi<br>Armi: ${r.armi ? 'sì' : 'no'} · Trappole: ${r.trappole ? 'sì' : 'no'}${MODS.filter(([k]) => r.mods?.[k]).map(([, n]) => ` · ${n}`).join('')}</p></div>` : '<div class="regole letta"><p>Aspetto le regole…</p></div>'; }
    else { c.innerHTML = `<div class="regole">${areneHtml()}${regoleHtml(false)}</div>`; miniature(); segnaArena(); c.querySelector('.regole')!.scrollTop = pos; }
    segna();
  };
  const segna = () => {
    F[0].mostra(io.ch, io.sk); F[1].mostra(lui?.ch ?? null, lui?.sk ?? 0); const [a, b] = [$('.p0'), $('.p1')];
    [io, lui].forEach((q, i) => { const p = i ? b : a, e = q ? ELEM[defOf(q.ch).elem] : ['', '#5a4d78', '#2a2140']; p.style.setProperty('--c1', e[1]); p.style.setProperty('--c2', e[2]); p.classList.toggle('pronti', !!q?.p); });
    $('.info', a).innerHTML = mosse(io.ch); $('.info', b).innerHTML = lui ? `<h3>${defOf(lui.ch).name}</h3><p class="tit">${lui.p ? 'È pronto!' : 'Sta scegliendo…'}</p>` : '<p class="tit">Si sta collegando…</p>';
    $('.col', a).innerHTML = [0, 1, 2].map((n) => `<button data-a="col" data-c="0${n}" class="${io.sk === n ? 'su' : ''} ${haColore(io.ch, n) ? '' : 'no'}" aria-label="Colore ${n + 1}">${n + 1}</button>`).join('');
    ui.querySelectorAll<HTMLElement>('.griglia [data-id]').forEach((x) => x.classList.toggle('t0', x.dataset.id === io.ch)); ui.querySelectorAll<HTMLElement>('.linguette button').forEach((x) => x.classList.toggle('su', x.dataset.k === tab)); const p = $('.pronto'); p.textContent = io.p ? 'Aspetto l’amico…' : 'Pronto!'; p.classList.toggle('att', io.p);
  };
  rifai = () => { if (ospite && tab === 'r') cont(); else segna(); }; cont();
}

// ------------------------------------------------------------------ avvio
tasti.esc = () => indietro();
document.addEventListener('visibilitychange', () => { if (document.hidden) { zitto(true); if (P && P.o.modo !== 'demo' && P.o.modo !== 'online' && !P.pausa && ui.className === 'vuota') indietro(); } else if (!P?.pausa) zitto(false); });
addEventListener('pointerdown', () => sveglia(), { capture: true });
addEventListener('gesturestart', (e) => e.preventDefault());
document.addEventListener('contextmenu', (e) => e.preventDefault());
addEventListener('beforeunload', () => link?.close());
/** Prove automatiche: ?prova=1 espone la partita alla pagina. */
if (new URLSearchParams(location.search).has('prova')) Object.assign(window, { furia: { get P() { return P; }, gioca, seme, get link() { return link; } } });
ui.className = 'carica'; ui.innerHTML = '<div><b>FURIA</b><i><s></s></i></div>';
avvia();
Promise.race([Promise.all([caricaFx((k) => { const s = ui.querySelector<HTMLElement>('.carica s, s'); if (s) s.style.transform = `scaleX(${k})`; }), document.fonts.load('20px "Press Start 2P"'), document.fonts.load('20px "Jersey 15"')]), new Promise((r) => setTimeout(r, 9000))]).then(() => { if (new URLSearchParams(location.search).has('codice')) online(); else casa(); });
