import '@fontsource/press-start-2p/latin-400.css';
import '@fontsource/jersey-15/latin-400.css';
import './styles.css';
import { ABILITY, ELEM, FIGHTERS, FINALI, chiBuono, defDi, defOf, nomeAb, nomeStile, pulito, supDi, POSE, type AbilityId, type Chi, type Creato, type FighterId } from './game/fighters';
import { BOSS, type BossId } from './game/boss';
import { STORIE } from './game/storia';
import { Guida } from './game/tutorial';
import { FACCINE, LANCI, PARTI, POSE_NOMI, faccina, nuovo } from './ui/creatore';
import { rng } from './core/util';
import { ARENAS, arenaOf, type ArenaId } from './game/arenas';
import { Partita, type Esito, type Scelte } from './game/partita';
import type { Mods } from './game/fight';
import type { ClipId } from './anim/poses';
import { caricaFx } from './render/pix';
import { avvia } from './render/squadra';
import { ritratto, viso } from './render/pixbody';
import { thumb } from './render/scenery';
import { bustoBoss, manoBoss, testaBoss } from './render/props';
import { clic, musica, sveglia, volumi, zitto } from './core/audio';
import { COLORI, haColore, sal, salva } from './core/save';
import { gamepads, tasti, tocco } from './core/input';
import { VERSIONE, hostGame, joinGame, type Link, type Formato, type Msg, type Regole } from './net/link';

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
  P = new Partita(cv, box, { modo: 'demo', squadre: [[{ id: a.id, sk: 0 }], [{ id: b.id, sk: 0 }]], arena: caso(ARENAS).id, seed: seme(), need: 1, time: 60, armi: true, trappole: true, mods: { energia: true } }, () => setTimeout(() => { if (P?.o.modo === 'demo') { P.chiudi(); P = null; demo(); } }, 0));
}
let avvisoT = 0;
function avviso(t: string) { let a = document.querySelector<HTMLElement>('.avviso'); if (!a) { a = document.createElement('div'); a.className = 'avviso'; document.body.append(a); } a.textContent = t; a.classList.add('su'); clearTimeout(avvisoT); avvisoT = window.setTimeout(() => a!.classList.remove('su'), 3400); }

function casa() {
  annulla?.(); annulla = null; demo(); musica('menu');
  pagina('casa', `<div class="logo"><h1 data-t="FURIA">FURIA</h1><p>${FIGHTERS.length} lottatori · 8 arene · 3 giganti</p></div>
  <nav><button class="gran" data-a="off" data-s="ok"><b>Gioca offline</b><span>Da solo o in due qui</span></button><button class="gran blu" data-a="on" data-s="ok"><b>Gioca online</b><span>Con un amico, col codice</span></button>
  <div class="riga"><button data-a="crea">Crea</button><button data-a="sfide">Sfide</button><button data-a="aiuto">Comandi</button><button data-a="opz">Opzioni</button></div></nav>`,
  { off: () => (sal.visto ? modi() : primaVolta()), on: online, sfide, crea: () => creatore(casa), aiuto: () => aiuto(casa), opz: () => opzioni(casa) });
}
const volto = (q: FighterId | Chi, s = 0, w = 116, h = 62, dir = 1, vis = 66, sotto = 27) => viso(typeof q === 'string' ? { id: q, sk: s } : q, 0, w, h, dir, vis, sotto);
/** la prima volta si propone di imparare, senza obbligare */
function primaVolta() {
  sal.visto = true; salva();
  velo('chiede', `<div class="box"><h2>È la prima volta?</h2><p>In un paio di minuti provi colpi, parata, presa, magia, aiuto e suprema.</p><div class="riga"><button class="ok" data-a="si" data-s="ok">Sì, insegnami</button><button data-a="no">No, voglio giocare</button></div></div>`, { si: tutorial, no: modi }, casa);
}
function tutorial() {
  const o: Scelte = { modo: 'allena', squadre: [[{ id: 'kael', sk: 0 }], [{ id: 'boro', sk: 1 }]], aiuti: [{ id: 'zaira', sk: 0 }, null], arena: 'tempio', seed: seme(), need: 1, time: 90, armi: false, trappole: false, mods: {}, guida: new Guida(tocco() && !gamepads(), () => {
    sfida('tutorial'); salva(); if (P) P.pausa = true; velo('ris', `<div class="box"><h1>Sei pronto!</h1><p>Adesso sai tutto quello che serve. Se dimentichi un tasto, lo trovi in Comandi e nella pausa.</p><div class="riga"><button class="ok" data-a="st" data-s="via">Inizia una storia</button><button data-a="mo">Altre modalità</button><button data-a="an">Rifai</button></div></div>`, { st: storia, mo: modi, an: tutorial }, modi); clic('apri');
  }) };
  gioca(o, () => modi(), () => pausa(modi));
}
function modi() {
  demo(); musica('menu'); const g = giornata(), fatto = sal.giorno.d === g.d;
  const M: [string, string, string, FighterId][] = [['storia', 'Storia', `${Object.values(sal.storia).filter((n) => (n ?? 0) >= 4).length} finali su ${FIGHTERS.length}`, 'kenji'], ['scontro', 'Scontro', 'Scegli tutto tu', 'kael'], ['squadre', '2 contro 2', 'Vi date il cambio', 'volt'], ['giganti', 'Giganti', 'In due contro un colosso', 'boro'], ['giorno', 'Oggi', fatto ? `Il tuo record: ${sal.giorno.p}` : 'La sfida del giorno', g.tu.id], ['torneo', 'Torneo', 'Sei lotte e un boss', 'toro'], ['soprav', 'Resisti', sal.record ? `Una vita. Record: ${sal.record}` : 'Una vita sola', 'nyx'], ['due', 'In due qui', 'Tastiera o gamepad', 'dissa'], ['allena', 'Allenati', 'Prova ogni mossa', 'oryn'], ['tutorial', 'Tutorial', 'Impara in due minuti', 'sahir']];
  pagina('modi', `${testa('Gioca offline')}<div class="carte">${M.map(([k, n, d, f]) => `<button class="carta" data-a="${k}" data-s="ok" style="--c1:${ELEM[defOf(f).elem][1]};--c2:${ELEM[defOf(f).elem][2]}"><i data-f="${f}"></i><b>${n}</b><span>${d}</span></button>`).join('')}</div>`,
  { storia, scontro: () => scelta('cpu'), squadre: () => scelta('squadre'), giganti: () => scelta('giganti'), giorno: sfidaDelGiorno, torneo: () => scelta('torneo'), soprav: () => scelta('soprav'), due: () => scelta('due'), allena: () => scelta('allena'), tutorial }, casa);
  ui.querySelectorAll<HTMLElement>('[data-f]').forEach((i) => i.append(volto(i.dataset.f as FighterId, 0, 150, 66, 1, 70, 40)));
}

// ------------------------------------------------------------------ figura animata
const fot = new Map<string, HTMLCanvasElement>();
const FW = 112, FH = 116;
const chiave = (q: Chi) => `${q.id}${q.sk}${q.st ?? 0}${q.cr ? JSON.stringify(q.cr) : ''}`;
function fotogramma(q: Chi, kk: string, c: ClipId | 'idle', t: number, dir: number) { const k = `${kk}${c}${t}${dir}`; let v = fot.get(k); if (!v) { if (fot.size > 260) fot.clear(); fot.set(k, (v = ritratto(q, 0, FW, FH, 0.46, c, t, -112, dir, 0, true))); } return v; }
class Figura {
  c: HTMLCanvasElement; private x: CanvasRenderingContext2D; private q: Chi | null = null; private kk = ''; private clip: ClipId = 'urlo'; private t0 = 0; private raf = 0; private ult = '';
  constructor(box: HTMLElement, private dir: 1 | -1) { this.c = document.createElement('canvas'); this.c.width = FW; this.c.height = FH; this.x = this.c.getContext('2d')!; box.append(this.c); this.raf = requestAnimationFrame(this.giro); }
  mostra(q: Chi | null, clip?: ClipId) { const k = q ? chiave(q) + (clip ?? '') : ''; if (k === this.kk && q) return; this.q = q; this.kk = k; if (q) { const d = defDi(q); this.clip = clip ?? ABILITY[d.s1].clip; } this.t0 = performance.now(); this.ult = ''; }
  private giro = () => {
    this.raf = requestAnimationFrame(this.giro); const n = Math.floor((performance.now() - this.t0) / 83); // 12 pose al secondo, come uno sprite
    let k = 'caso' + (n >> 1) % 2; if (this.q) { const f = n * 5; k = f < 46 ? `${this.clip}|${f}` : f < 60 ? `${this.clip}|46` : `idle|${((n * 5) % 120) - ((n * 5) % 10)}`; }
    if (k === this.ult) return; this.ult = k; this.x.clearRect(0, 0, FW, FH);
    if (!this.q) { this.x.fillStyle = '#ffe26b'; this.x.font = '48px "Press Start 2P"'; this.x.textAlign = 'center'; this.x.fillText('?', FW / 2 + 3, FH / 2 + 26); return; }
    const [c, t] = k.split('|'); this.x.drawImage(fotogramma(this.q, this.kk, c as ClipId, Number(t), this.dir), 0, 0);
  };
  via() { cancelAnimationFrame(this.raf); }
}

// ------------------------------------------------------------------ scelta del lottatore
type Giro = 'cpu' | 'squadre' | 'giganti' | 'torneo' | 'soprav' | 'due' | 'allena';
/** una casella della scelta: lottatore, 'caso', creato ('cr0'...) oppure nessuno ('') */
interface Sel { id: string; sk: number; st: 0 | 1 }
const S = (id: string, sk = 0): Sel => ({ id, sk, st: 0 });
const posti: [Sel, Sel][] = [[S(sal.tu, sal.tuS), S(sal.spalla)], [S(sal.lui), S('')]];
let formato: Formato = '1', bossDue: BossId = 'colosso';
const chiDi = (q: Sel): Chi | null => { if (q.id === 'caso' || !q.id) return null; const m = /^cr(\d)$/.exec(q.id), cr = m ? sal.creati[Number(m[1])] : undefined; return cr ? { id: cr.c, sk: 0, cr } : m ? { id: 'kael', sk: 0 } : { id: q.id as FighterId, sk: q.sk, st: q.st }; };
const sciogli = (q: Sel, no: FighterId[] = []): Chi => chiDi(q) ?? { id: caso(aperti().filter((f) => !no.includes(f.id))).id, sk: 0, st: Math.random() < 0.3 ? 1 : 0 };
/** due uguali in campo: il secondo cambia colore, così si distinguono */
const distingui = (a: Chi, b: Chi): Chi => (a.id === b.id && a.sk === b.sk && !b.cr && !a.cr ? { ...b, sk: (b.sk + 1) % 3 } : b);
const mosse = (q: Chi | null, breve = false) => { if (!q) return '<h3>A caso</h3><p class="tit">Una sorpresa</p>'; const d = defDi(q), D = (a: AbilityId) => `<li><b>${nomeAb(d, a)}</b>${ABILITY[a].desc}</li>`; return `<h3>${d.name}</h3><p class="tit">${d.title}</p>${breve ? '' : `<ul>${D(d.s1)}${D(d.s2)}<li class="sup"><b>${d.supName}</b>Mossa suprema, a energia piena.</li><li><b>${FINALI[supDi(d)].nome}</b>Il suo colpo finale.</li></ul>`}`; };
/** le caselle con tutti i lottatori, quelli creati e in fondo le scelte speciali */
const grigliaHtml = (nessuno: boolean, casoSi = true) => `<div class="griglia">${FIGHTERS.map((f) => { const no = f.id === 'azrak' && !sal.azrak; return `<button data-a="ch" data-id="${f.id}" ${no ? 'class="no"' : ''} style="--c1:${ELEM[f.elem][1]};--c2:${ELEM[f.elem][2]}"><i></i><span>${no ? '???' : f.name}</span></button>`; }).join('')}${sal.creati.map((c, i) => { const T = ELEM[defDi({ id: c.c, sk: 0, cr: c }).elem]; return `<button data-a="ch" data-id="cr${i}" style="--c1:${T[1]};--c2:${T[2]}"><i></i><span>${c.n}</span></button>`; }).join('')}${casoSi ? '<button data-a="ch" data-id="caso" style="--c1:#ffe26b;--c2:#6b4a10"><i class="q">?</i><span>A caso</span></button>' : ''}${nessuno ? '<button data-a="ch" data-id="" style="--c1:#b7a4d8;--c2:#2a1a4a"><i class="q">–</i><span>Nessuno</span></button>' : ''}</div>`;
const visiGriglia = (r: ParentNode = ui) => r.querySelectorAll<HTMLElement>('.griglia [data-id]').forEach((b) => { const id = b.dataset.id!; if (id && id !== 'caso') $('i', b).append(volto(chiDi(S(id))!)); });
const etichette = (f: Formato): [string, string] => (f === '2' ? ['Primo', 'Secondo'] : ['Lottatore', 'Aiuto']);
/** colori e stili sotto la figura */
const tinteHtml = (l: number, q: Sel, libero: boolean) => { const c = chiDi(q); if (!c || c.cr) return ''; return `<div class="col">${[0, 1, 2].map((n) => `<button data-a="col" data-c="${l}${n}" class="${q.sk === n ? 'su' : ''} ${haColore(c.id, n) || libero ? '' : 'no'}" aria-label="Colore ${n + 1}">${n + 1}</button>`).join('')}</div><div class="col sti">${[0, 1].map((n) => `<button data-a="sti" data-c="${l}${n}" class="${q.st === n ? 'su' : ''}">${nomeStile(c.id, n)}</button>`).join('')}</div>`; };
const coloraPan = (p: HTMLElement, c: Chi | null) => { const T = c ? ELEM[defDi(c).elem] : ['', '#ffe26b', '#6b4a10']; p.style.setProperty('--c1', T[1]); p.style.setProperty('--c2', T[2]); };
const nomeSel = (q: Sel) => { const c = chiDi(q); return c ? defDi(c).name : q.id ? 'A caso' : 'Nessuno'; };
const chiuso = (id: string) => { if (id !== 'azrak' || sal.azrak) return false; clic('no'); avviso('Azrak si sblocca vincendo il Torneo.'); return true; };
const coloreNo = (id: FighterId, i: number) => { clic('no'); avviso(`Vinci ${COLORI[i]} lotte con ${defOf(id).name} per questo colore (ne hai ${sal.vinte[id] ?? 0}).`); };
const F_NOMI: [Formato, string][] = [['1', '1 contro 1'], ['2', '2 contro 2'], ['g', 'Gigante']];
function scelta(g: Giro) {
  const duo = g !== 'torneo' && g !== 'soprav'; let lato = 0, posto = 0, scelto = false; const umano = g === 'due';
  if (g !== 'due') formato = g === 'squadre' ? '2' : g === 'giganti' ? 'g' : '1';
  if (chiDi(posti[0][0])?.id === 'azrak' && !sal.azrak) posti[0][0] = S('kael');
  const TIT: Record<Giro, string> = { cpu: 'Scegli i lottatori', squadre: 'Scegli le squadre', giganti: 'Chi viene con te?', torneo: 'Torneo: scegli chi sei', soprav: 'Resisti: scegli chi sei', due: 'In due qui', allena: 'Allenamento' };
  const nomi = () => (umano ? ['Giocatore 1', 'Giocatore 2'] : ['Tu', formato === 'g' ? 'Compagno' : formato === '2' ? 'Avversari' : 'Avversario']);
  const pan = (l: number) => `<section class="pan p${l}" data-a="l${l}"><em></em><div class="posti"></div><div class="fig"></div><div class="tinte"></div><div class="info"></div></section>`;
  pagina('scelta' + (duo ? '' : ' uno'), `${testa(TIT[g], `${umano ? `<div class="seg forma">${F_NOMI.map(([k, n]) => `<button data-a="fo" data-k="${k}">${n}</button>`).join('')}</div>` : ''}<button class="ok" data-a="avanti" data-s="ok">Avanti</button>`)}
  <div class="tre">${pan(0)}<div class="cont"></div>
  ${duo ? pan(1) : `<section class="pan testo"><em>Come funziona</em><p>${g === 'torneo' ? 'Sei avversari, sempre più forti. L’ultimo è <b>Azrak, Re del Vuoto</b>: se lo batti, diventa tuo.' : 'Hai una sola vita. Dopo ogni vittoria recuperi un quarto della salute e arriva qualcuno di più forte.'}</p><p>${g === 'torneo' ? (sal.tornei ? `Tornei vinti: <b>${sal.tornei}</b>` : 'Se perdi puoi ritentare la stessa lotta.') : `Record: <b>${sal.record}</b> avversari`}</p><div class="diff"></div></section>`}</div>`,
  {
    l0: () => { if (lato) { lato = 0; posto = 0; segna(); } }, l1: () => { if (!lato) { lato = 1; posto = 0; segna(); } },
    po: (b) => { [lato, posto] = b.dataset.c!.split('').map(Number); scelto = true; segna(); }, fo: (b) => { formato = b.dataset.k as Formato; posto = 0; segna(); },
    ch: (b) => { const id = b.dataset.id!; if (chiuso(id)) return; posti[lato][posto] = S(id); if (duo && !scelto && !lato && !posto) { scelto = true; if (formato === '2') posto = 1; else lato = 1; } segna(); },
    col: (b) => { const [l, i] = b.dataset.c!.split('').map(Number), q = posti[l][l === lato ? posto : 0], c = chiDi(q); if (!c) return; if (!haColore(c.id, i) && !(l && !umano)) return coloreNo(c.id, i); q.sk = i; segna(); },
    sti: (b) => { const [l, i] = b.dataset.c!.split('').map(Number); posti[l][l === lato ? posto : 0].st = i as 0; segna(); },
    dif: (b) => { sal.diff = Number(b.dataset.i); salva(); segna(); },
    avanti: () => { const [a, b] = posti; if (a[0].id !== 'caso' && FIGHTERS.some((f) => f.id === a[0].id)) { sal.tu = a[0].id as FighterId; sal.tuS = a[0].sk; } if (formato !== '2' && (!a[1].id || FIGHTERS.some((f) => f.id === a[1].id))) sal.spalla = a[1].id as FighterId; if (b[0].id === 'caso' || FIGHTERS.some((f) => f.id === b[0].id)) sal.lui = b[0].id as FighterId; salva(); if (formato === 'g') giganti(g); else if (duo) arena(g); else if (g === 'torneo') torneo(); else sopravvivenza(); },
  }, modi);
  const F = [...ui.querySelectorAll<HTMLElement>('.fig')].map((b, i) => new Figura(b, i ? -1 : 1)); smonta = () => F.forEach((f) => f.via()); let gr = '';
  const segna = () => {
    if (formato === '2') for (const p of posti) if (!p[1].id) p[1] = S('caso');
    const kg = formato !== '2' && posto ? 'n' : 's'; if (kg !== gr) { gr = kg; const c = $('.cont'); c.innerHTML = grigliaHtml(kg === 'n'); visiGriglia(c); }
    posti.forEach((due, i) => { const p = ui.querySelector<HTMLElement>('.p' + i); if (!p) return; const n = i === lato ? posto : 0, q = due[n], c = chiDi(q); p.classList.toggle('su', duo && lato === i); $('em', p).textContent = nomi()[i];
      $('.posti', p).innerHTML = etichette(formato).map((t, k) => `<button data-a="po" data-c="${i}${k}" class="${i === lato && k === posto ? 'su' : ''}"><small>${t}</small>${nomeSel(due[k])}</button>`).join('');
      F[i].mostra(c); $('.info', p).innerHTML = q.id ? mosse(c) : '<h3>Nessuno</h3><p class="tit">Combatti senza aiuto.</p>'; coloraPan(p, c); $('.tinte', p).innerHTML = tinteHtml(i, q, i === 1 && !umano); });
    ui.querySelectorAll<HTMLElement>('.griglia [data-id]').forEach((b) => { b.classList.toggle('t0', b.dataset.id === posti[0][lato ? 0 : posto].id); b.classList.toggle('t1', duo && b.dataset.id === posti[1][lato ? posto : 0].id); });
    ui.querySelectorAll<HTMLElement>('.forma button').forEach((b) => b.classList.toggle('su', b.dataset.k === formato));
    const d = ui.querySelector('.diff'); if (d) d.innerHTML = LIVELLI.map(([n], i) => `<button data-a="dif" data-i="${i}" class="${sal.diff === i ? 'su' : ''}">${n}</button>`).join('');
  };
  segna();
}
/** squadre e aiuti pronti per la lotta, dalle caselle scelte */
function schiera(f: Formato): Pick<Scelte, 'squadre' | 'aiuti'> {
  const [A, B] = posti, a = sciogli(A[0]), b = distingui(a, sciogli(B[0], [a.id]));
  if (f === '2') { const a2 = distingui(a, sciogli(A[1], [a.id, b.id])), b2 = sciogli(B[1], [a.id, b.id, a2.id]); return { squadre: [[a, a2], [b, distingui(b, distingui(a2, b2))]] }; }
  const ai = (q: Sel, no: Chi): Chi | null => (q.id ? distingui(no, sciogli(q, [a.id, b.id])) : null); return { squadre: [[a], [b]], aiuti: [ai(A[1], a), ai(B[1], b)] };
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
  const o: Scelte = rivincita ? { ...rivincita, seed: seme() } : { modo: g === 'due' ? 'due' : g === 'allena' ? 'allena' : 'cpu', ...schiera(formato), arena: sal.arena as ArenaId, seed: seme(), need: g === 'allena' ? 1 : sal.need, time: sal.time, armi: sal.armi, trappole: sal.trappole && g !== 'allena', mods: { ...mods }, liv: LIVELLI[sal.diff][1] };
  gioca(o, (e) => risultato(e, o, { bis: () => scontro(g, o), cambia: () => scelta(g) }), () => pausa(() => scelta(g), g === 'allena'));
}

// ------------------------------------------------------------------ giganti
const gigante = (id: BossId) => { const c = document.createElement('canvas'); c.width = 190; c.height = 128; const x = c.getContext('2d')!; x.imageSmoothingEnabled = false; const b = bustoBoss(id), t = testaBoss(id, 1), m = manoBoss(id, 0); x.drawImage(b, 60, 26); x.drawImage(t, 46, -4); x.drawImage(m, 2, 60); return c; };
const giganteHtml = () => BOSS.map((b) => `<button class="carta" data-a="bo" data-id="${b.id}" style="--c1:${ELEM[b.elem][1]};--c2:${ELEM[b.elem][2]}"><i data-b="${b.id}"></i><b>${b.name}</b><span>${sal.giganti.includes(b.id) ? 'Abbattuto!' : b.title}</span></button>`).join('');
const giganteVisi = () => ui.querySelectorAll<HTMLElement>('[data-b]').forEach((i) => i.append(gigante(i.dataset.b as BossId)));
function giganti(g: Giro) {
  pagina('modi giganti', `${testa('Scegli il gigante')}<div class="carte tre-carte">${giganteHtml()}</div><p class="contro">Para o salta la mano, poi colpiscila quando resta a terra. Finita la corazza, il gigante crolla: è il momento della testa.</p>${g === 'due' ? '' : '<div class="diff seg"></div>'}`, { bo: (b) => { bossDue = b.dataset.id as BossId; lottaGigante(g, bossDue); }, dif: (b) => { sal.diff = Number(b.dataset.i); salva(); dif(); } }, () => scelta(g));
  const dif = () => { const d = ui.querySelector('.diff'); if (d) d.innerHTML = LIVELLI.map(([n], i) => `<button data-a="dif" data-i="${i}" class="${sal.diff === i ? 'su' : ''}">${n}</button>`).join(''); }; dif(); giganteVisi();
}
const campoGigante = (b: BossId, d = sal.diff) => ({ boss: b, arena: BOSS.find((x) => x.id === b)!.arena, need: 1, time: 180, armi: false, trappole: false, mul1: [0.7, 0.9, 1.1, 1.3][d] });
function lottaGigante(g: Giro, b: BossId, prima?: Scelte) {
  const o: Scelte = prima ? { ...prima, seed: seme() } : { modo: g === 'due' ? 'due' : 'cpu', ...schiera('g'), ...campoGigante(b, g === 'due' ? 1 : sal.diff), seed: seme(), mods: {}, liv: 0.7 };
  gioca(o, (e) => risultato(e, o, { bis: () => lottaGigante(g, b, o), cambia: () => scelta(g) }), () => pausa(() => scelta(g)));
}

// ------------------------------------------------------------------ storia
const passo = (id: FighterId) => sal.storia[id] ?? 0;
function storia() {
  demo(); musica('menu');
  pagina('scelta stor', `${testa('Storia: di chi?', `<span class="conto">${FIGHTERS.filter((f) => passo(f.id) >= 4).length} / ${FIGHTERS.length}</span>`)}<div class="cont">${grigliaHtml(false, false)}</div>`, { ch: (b) => { const id = b.dataset.id!; if (chiuso(id)) return; if (passo(id as FighterId) >= 4) delete sal.storia[id as FighterId]; capitolo(id as FighterId); } }, modi);
  ui.querySelectorAll<HTMLElement>('.griglia [data-id]').forEach((b) => { const id = b.dataset.id!; if (id.startsWith('cr')) return b.remove(); const n = passo(id as FighterId); $('i', b).append(volto(id as FighterId)); if (n) $('span', b).textContent = `${defOf(id as FighterId).name} ${n >= 4 ? '✓' : `${n}/4`}`; });
}
/** dialogo a tutto schermo: due figure, una riga alla volta */
function dialogo(tit: string, a: FighterId, b: FighterId | null, ar: ArenaId, righe: string[], poi: () => void, nomePoi: string, via: () => void) {
  demo(); let i = 0; const nomeB = b ? defOf(b).name : '';
  pagina('dialogo', `<div class="sfondo"></div>${testa(tit)}<div class="attori"><div class="fig a0"></div><div class="fig a1"></div></div><button class="battuta" data-a="av"><b></b><span></span><em></em></button>`, { av: () => { if (++i >= righe.length) poi(); else segna(); } }, via);
  $('.sfondo').append(thumb(ar, 320, 150)); const F = [new Figura($('.a0'), 1), ...(b ? [new Figura($('.a1'), -1)] : [])]; smonta = () => F.forEach((f) => f.via()); F[0].mostra({ id: a, sk: 0 }); if (b) F[1].mostra({ id: b, sk: 0 });
  const segna = () => { const r = righe[i], lui = r.startsWith('>'), nar = r.startsWith('*'), c = ELEM[defOf(lui && b ? b : a).elem]; $('.battuta b').textContent = nar ? '' : lui ? nomeB : defOf(a).name; $('.battuta b').style.color = c[1]; $('.battuta span').textContent = r.replace(/^[>*]/, ''); $('.battuta em').textContent = i === righe.length - 1 ? nomePoi : 'Avanti'; $('.battuta').classList.toggle('dx', lui); $('.a0').classList.toggle('zitto', lui); $('.a1').classList.toggle('zitto', !lui && !nar); };
  segna();
}
function capitolo(id: FighterId) {
  const G = STORIE[id], k = passo(id), L = LIVELLI[sal.diff][1], poi = (n: number) => { sal.storia[id] = n; salva(); };
  if (k >= 3) {
    const o = (): Scelte => ({ modo: 'cpu', squadre: [[{ id, sk: 0 }], [{ id: G.rivale, sk: 0 }]], aiuti: [null, null], ...campoGigante(G.boss), seed: seme(), mods: {}, liv: 0.75, nota: 'Ultimo capitolo' });
    const via = () => { const q = o(); gioca(q, (e) => { if (e.win !== 0) return risultato(e, q, { bis: via, cambia: storia, bisT: 'Ritenta', cambiaT: 'Lascia la storia' }); poi(4); sfida('storia'); premi(e, q); finale(id); }, () => pausa(storia)); };
    return dialogo(`Capitolo 4 · ${BOSS.find((b) => b.id === G.boss)!.name}`, id, G.rivale, BOSS.find((b) => b.id === G.boss)!.arena, G.prima, via, 'Combatti!', storia);
  }
  const C = G.cap[k], via = () => { const q: Scelte = { modo: 'cpu', squadre: [[{ id, sk: 0 }], [{ id: C.con, sk: 0 }]], aiuti: [null, null], arena: C.ar, seed: seme(), need: k === 2 ? 2 : 1, time: 90, armi: true, trappole: true, mods: {}, liv: Math.min(1, L - 0.08 + k * 0.08), nota: `Capitolo ${k + 1}` };
    gioca(q, (e) => { if (e.win !== 0) return risultato(e, q, { bis: via, cambia: storia, bisT: 'Ritenta', cambiaT: 'Lascia la storia' }); poi(k + 1); risultato(e, q, { bis: () => dialogo(C.t, id, C.con, C.ar, ['*' + C.dopo], () => capitolo(id), 'Continua', storia), cambia: storia, bisT: 'Continua la storia', cambiaT: 'Esci' }); }, () => pausa(storia)); };
  dialogo(`Capitolo ${k + 1} · ${C.t}`, id, C.con, C.ar, C.r, via, 'Combatti!', storia);
}
function finale(id: FighterId) {
  const G = STORIE[id]; clic('apri');
  dialogo(G.fine[0], id, G.rivale, BOSS.find((b) => b.id === G.boss)!.arena, G.fine[1].match(/[^.!?]+[.!?]+[”"]?\s*(?:[^.!?]{0,40}[.!?]+[”"]?\s*)?/g)!.map((r) => '*' + r.trim()), storia, 'Fine', storia); ui.classList.add('fine');
}

// ------------------------------------------------------------------ sfida del giorno
/** la stessa per tutti: esce dalla data */
function giornata() {
  const d = new Date().toISOString().slice(0, 10), n = Number(d.replace(/-/g, '')), r = rng(n), A = FIGHTERS.filter((f) => !f.boss), p = <T>(a: readonly T[]) => a[Math.floor(r() * a.length)]; for (let i = 0; i < 5; i++) r();
  const tu = p(A), lui = p(A.filter((f) => f !== tu)), m = p(MODS); return { d, seme: n % 1e9, tu: { id: tu.id, sk: 0, st: r() < 0.5 ? 0 : 1 } as Chi, lui: { id: lui.id, sk: 0, st: r() < 0.5 ? 0 : 1 } as Chi, ar: p(ARENAS).id, m };
}
const punti = (e: Esito) => (e.win === 0 ? 1000 + Math.round(e.hpK * 600) + Math.max(0, 90 - e.tempo) * 8 : 0) + Math.min(e.dealt, 1200) + e.best * 25 + e.parate * 60 + e.prese * 40 + (e.finale ? 200 : 0);
function sfidaDelGiorno() {
  demo(); const g = giornata(), mio = sal.giorno.d === g.d ? sal.giorno : { d: g.d, p: 0, n: 0 }, a = defDi(g.tu), b = defDi(g.lui);
  const via = () => { const o: Scelte = { modo: 'cpu', squadre: [[g.tu], [g.lui]], arena: g.ar, seed: g.seme, need: 1, time: 90, armi: true, trappole: true, mods: { [g.m[0]]: true }, liv: 0.62, nota: 'Sfida del giorno' };
    gioca(o, (e) => { const p = punti(e), meglio = p > mio.p; sal.giorno = { d: g.d, p: Math.max(p, mio.p), n: mio.n + 1 }; sfida('giorno'); salva(); risultato(e, o, { bis: () => { sfidaDelGiorno(); }, cambia: modi, bisT: 'Riprova', cambiaT: 'Altre modalità', titolo: `${p} punti`, sotto: meglio ? 'È il tuo nuovo record di oggi!' : `Il tuo record di oggi resta ${mio.p}.` }); }, () => pausa(sfidaDelGiorno)); };
  pagina('giorno', `${testa('La sfida del giorno', '<button class="ok" data-a="via" data-s="via">Combatti!</button>')}<div class="duello"><div class="fig"></div><div class="mezzo"><h3>${a.name} <small>${a.stile ?? ''}</small></h3><p>contro</p><h3>${b.name} <small>${b.stile ?? ''}</small></h3><p>${arenaOf(g.ar).name}</p><p class="reg">${g.m[1]}: ${g.m[2].toLowerCase()}</p></div><div class="fig"></div></div><p class="contro">Oggi è uguale per tutti. ${mio.p ? `Il tuo record: <b>${mio.p}</b> punti.` : 'Vinci in fretta, con tanta vita e con combo lunghe.'}</p>${mio.p ? '<div class="riga cen"><button data-a="manda">Manda il punteggio a un amico</button></div>' : ''}`,
  { via, manda: () => void condividi(`Sfida del giorno su Furia: ho fatto ${mio.p} punti con ${a.name}. Batti questo!`, location.origin + location.pathname) }, modi);
  const F = [...ui.querySelectorAll<HTMLElement>('.fig')].map((x, i) => new Figura(x, i ? -1 : 1)); smonta = () => F.forEach((f) => f.via()); F[0].mostra(g.tu); F[1].mostra(g.lui);
}
async function condividi(text: string, url: string) { try { if (navigator.share) await navigator.share({ title: 'Furia', text, url }); else { await navigator.clipboard.writeText(`${text} ${url}`); avviso('Copiato: incollalo dove vuoi.'); } } catch { /* ha chiuso la finestra di condivisione */ } }

// ------------------------------------------------------------------ crea il tuo lottatore
function creatore(torna: () => void, quale = -1) {
  demo();
  if (quale < 0) {
    pagina('creati', `${testa('I tuoi lottatori')}<div class="carte">${sal.creati.map((c, i) => { const T = ELEM[defDi({ id: c.c, sk: 0, cr: c }).elem]; return `<button class="carta" data-a="apri" data-i="${i}" style="--c1:${T[1]};--c2:${T[2]}"><i data-c="${i}"></i><b>${c.n}</b><span>Tocca per cambiarlo</span></button>`; }).join('')}${sal.creati.length < 6 ? '<button class="carta" data-a="nuovo" style="--c1:#ffd23d;--c2:#6b4a10"><i class="q">+</i><b>Nuovo</b><span>Corpo, colori, guardia e mosse</span></button>' : ''}</div>`, { apri: (b) => creatore(torna, Number(b.dataset.i)), nuovo: () => creatore(torna, sal.creati.length) }, torna);
    ui.querySelectorAll<HTMLElement>('[data-c]').forEach((i) => { const c = sal.creati[Number(i.dataset.c)]; i.append(volto({ id: c.c, sk: 0, cr: c }, 0, 150, 90, 1, 74, 58)); }); return;
  }
  const esiste = quale < sal.creati.length, c: Creato = structuredClone(esiste ? sal.creati[quale] : nuovo()); let tab = 'corpo', clip: ClipId | undefined;
  const TAB: [string, string][] = [['corpo', 'Corpo'], ['colori', 'Colori'], ['guardia', 'Guardia'], ['mosse', 'Mosse']], B = (k: string, v: string, n: string, su: boolean, cls = '') => `<button data-a="v" data-k="${k}" data-v="${v}" class="${su ? 'su' : ''} ${cls}">${n}</button>`, chi = aperti();
  pagina('creatore', `${testa('Crea il tuo lottatore', `${esiste ? '<button class="rosso" data-a="via">Elimina</button>' : ''}<button class="ok" data-a="salva" data-s="ok">Salva</button>`)}<div class="due"><section class="pan"><input class="nomec" maxlength="10" value="${c.n}" aria-label="Nome" autocomplete="off" spellcheck="false" /><div class="fig"></div><p class="tit rias"></p></section><div class="mezzo"><div class="linguette">${TAB.map(([k, n]) => `<button data-a="tab" data-k="${k}">${n}</button>`).join('')}</div><div class="cont"></div></div></div>`, {
    tab: (b) => { tab = b.dataset.k!; clip = undefined; rif(); },
    v: (b) => { const k = b.dataset.k!, v = b.dataset.v!; clip = undefined; if (k.startsWith('t')) c.tinte[Number(k[1])] = v; else { (c as unknown as Record<string, string>)[k] = v; if (k === 's1' && c.s2 === v) c.s2 = ab.find((a) => a !== v)!; if (k === 's2' && c.s1 === v) c.s1 = ab.find((a) => a !== v)!; if (k === 's1' || k === 's2') clip = ABILITY[v as AbilityId].clip; if (k === 'g') clip = 'urlo'; if (k === 'l') clip = ({ avanti: 'getto', dietro: 'sopra', giu: 'solleva', alto: 'alto' } as const)[v as 'giu']; } rif(); },
    salva: () => { c.n = pulito($<HTMLInputElement>('.nomec').value, 10) || 'Sfidante'; sal.creati[quale] = c; sfida('crea'); salva(); avviso(`${c.n} è pronto: lo trovi tra i lottatori.`); creatore(torna); },
    via: () => { sal.creati.splice(quale, 1); for (const p of posti.flat()) if (p.id.startsWith('cr')) Object.assign(p, S('kael')); salva(); creatore(torna); },
  }, () => creatore(torna));
  const ab = (Object.keys(ABILITY) as AbilityId[]).filter((a) => a !== 'getta'), F = new Figura($('.fig'), 1); smonta = () => F.via(); $<HTMLInputElement>('.nomec').oninput = (e) => { c.n = pulito((e.target as HTMLInputElement).value, 10) || 'Sfidante'; };
  const rif = () => {
    const q: Chi = { id: c.c, sk: 0, cr: c }, d = defDi(q), el = $('.cont'), y = el.querySelector('.lista')?.scrollTop ?? 0, sez = (t: string, h: string) => `<label>${t}</label><div class="seg mod">${h}</div>`;
    el.innerHTML = `<div class="lista">${tab === 'corpo' ? `<div class="griglia corpi">${chi.map((f) => `<button data-a="v" data-k="c" data-v="${f.id}" class="${c.c === f.id ? 't0' : ''}" style="--c1:${ELEM[f.elem][1]};--c2:${ELEM[f.elem][2]}"><i></i><span>${f.name}</span></button>`).join('')}</div>` : tab === 'colori' ? PARTI.map(([n, t], i) => `<div class="voce"><label>${n}</label><div class="campioni">${t.map((x) => `<button data-a="v" data-k="t${i}" data-v="${x}" class="${c.tinte[i] === x ? 'preso' : ''}" style="background:${x}" aria-label="${n} ${x}"></button>`).join('')}</div></div>`).join('') : tab === 'guardia' ? `<div class="seg mod">${POSE.map((g) => B('g', g, POSE_NOMI[g], c.g === g)).join('')}</div>` : sez('Pugni come', chi.map((f) => B('p', f.id, f.name, c.p === f.id)).join('')) + sez('Calci come', chi.map((f) => B('k', f.id, f.name, c.k === f.id)).join('')) + sez('Prima magia', ab.map((a) => B('s1', a, ABILITY[a].name, c.s1 === a)).join('')) + sez('Seconda magia', ab.map((a) => B('s2', a, ABILITY[a].name, c.s2 === a)).join('')) + sez('Suprema', chi.map((f) => B('sup', f.id, f.supName, c.sup === f.id)).join('')) + sez('Presa', LANCI.map(([l, n]) => B('l', l, n, c.l === l)).join(''))}</div>`;
    if (tab === 'corpo') el.querySelectorAll<HTMLElement>('.corpi button').forEach((b) => $('i', b).append(volto(b.dataset.v as FighterId))); el.querySelector('.lista')!.scrollTop = y;
    coloraPan($('.pan'), q); F.mostra(structuredClone(q), clip); $('.rias').textContent = `${nomeAb(d, d.s1)} · ${nomeAb(d, d.s2)} · ${d.supName}`; ui.querySelectorAll<HTMLElement>('.linguette button').forEach((b) => b.classList.toggle('su', b.dataset.k === tab));
  };
  rif();
}

// ------------------------------------------------------------------ pausa, risultato
function velo(cls: string, html: string, az: Azioni, torna: () => void) { pagina('velo ' + cls, html, az, torna); }
function pausa(esci: () => void, allena = false) {
  if (!P || P.o.modo === 'demo') return; const on = P.o.modo === 'online'; P.pausa = true; if (!on) zitto(true);
  const via = () => { zitto(false); sveglia(); if (P) P.pausa = false; ui.innerHTML = ''; ui.className = 'vuota'; indietro = () => pausa(esci, allena); }, chi = P.o.squadre[P.o.me ?? 0][P.f.s.f[P.o.me ?? 0].m];
  const man = () => `<label>Il manichino</label><div class="seg">${(['fermo', 'para', 'attacca'] as const).map((k) => `<button data-a="man" data-k="${k}" class="${P!.manichino === k ? 'su' : ''}">${{ fermo: 'Sta fermo', para: 'Para', attacca: 'Attacca' }[k]}</button>`).join('')}</div>`;
  velo('ferma', `<div class="box"><h2>${on ? 'Menu' : 'Pausa'}</h2>${on ? '<p class="pic">La lotta online non si ferma.</p>' : ''}<div class="corpo"><div class="azioni"><button class="ok" data-a="via">${on ? 'Torna alla lotta' : 'Riprendi'}</button><button data-a="opz">Opzioni</button><button class="rosso" data-a="esci" data-s="no">Esci dalla lotta</button><div class="man">${allena ? man() : ''}</div></div><div class="lista">${comandiHtml(chi)}</div></div></div>`,
  { via, opz: () => opzioni(() => pausa(esci, allena)), esci: () => { zitto(false); esci(); }, man: (b) => { P!.manichino = b.dataset.k as 'fermo'; ui.querySelector('.man')!.innerHTML = man(); } }, via);
}
const sfida = (k: string) => { if (sal.sfide.includes(k)) return false; sal.sfide.push(k); return true; };
/** segna vittorie, colori e sfide; restituisce le novità da festeggiare */
function premi(e: Esito, o: Scelte): string[] {
  const n: string[] = [], me = o.me ?? 0, chi = o.squadre[me][0], id = chi.id, S = (k: string) => { if (sfida(k)) n.push(`Sfida riuscita: ${SFIDE.find((s) => s[0] === k)![1]}`); };
  if (o.modo === 'allena' || o.modo === 'due') { if (o.boss && e.win === 0 && !sal.giganti.includes(o.boss)) { sal.giganti.push(o.boss); salva(); } return n; } sal.lotte++;
  if (e.best >= 8) S('combo'); if (e.parate >= 3) S('parate'); if (e.prese >= 3) S('prese'); if (e.zona) S('zona');
  if (e.win === (o.boss ? 0 : me)) {
    if (!chi.cr) { const v = (sal.vinte[id] = (sal.vinte[id] ?? 0) + 1); COLORI.forEach((c, i) => { if (i && v === c) n.push(`Nuovo colore per ${defOf(id).name}`); }); }
    S('prima'); if (e.intatto) S('intatto'); if (e.suprema) S('suprema'); if (e.finale) S('finale'); if (e.hpK > 0 && e.hpK < 0.1) S('filo'); if (o.modo === 'online') S('online'); if (o.modo === 'cpu' && (o.liv ?? 0) >= 1) S('furia'); if (o.squadre[0].length > 1) S('squadra'); if (FIGHTERS.filter((f) => !f.boss).every((f) => sal.vinte[f.id])) S('tutti');
    if (o.boss) { if (!sal.giganti.includes(o.boss)) sal.giganti.push(o.boss); S('gigante'); if (sal.giganti.length >= BOSS.length) S('giganti'); }
  }
  salva(); return n;
}
function risultato(e: Esito, o: Scelte, az: { bis: () => void; cambia: () => void; bisT?: string; cambiaT?: string; titolo?: string; sotto?: string }) {
  const n = premi(e, o), me = o.boss ? 0 : o.me ?? 0, w = e.win, sq = o.squadre[0].length > 1, nome = (i: number) => (o.boss && i === 1 ? BOSS.find((b) => b.id === o.boss)!.name : defDi(o.squadre[i][0]).name), capo = BOSS.find((b) => b.id === o.boss);
  const T = w < 0 ? 'Parità' : o.modo === 'due' && !o.boss ? `Vince ${sq ? `la squadra ${w + 1}` : nome(w)}` : w === me ? (o.boss ? 'Abbattuto!' : 'Vittoria!') : 'Sconfitta', perso = w >= 0 && w !== me && (o.modo !== 'due' || !!o.boss);
  const frase = w < 0 ? 'Nessuno dei due è caduto.' : capo ? (w ? `${capo.name}, ${capo.title}. ${capo.bio}` : `${nome(0)} e ${defDi(o.squadre[1][0]).name} hanno buttato giù ${capo.name}.`) : `${nome(w)}: “${defDi(o.squadre[w][0]).bio}”`;
  velo('ris' + (perso ? ' perso' : ''), `<div class="box"><h1>${az.titolo ?? T}</h1><p>${az.sotto ?? frase}</p><div class="dati"><span><b>${e.best}</b>combo migliore</span><span><b>${e.parate}</b>parate perfette</span><span><b>${Math.round(e.hpK * 100)}%</b>vita rimasta</span></div>${n.length ? `<div class="novita">${n.map((x) => `<i>${x}</i>`).join('')}</div>` : ''}<div class="riga"><button class="ok" data-a="bis" data-s="via">${az.bisT ?? 'Rivincita'}</button><button data-a="cambia">${az.cambiaT ?? 'Cambia lottatori'}</button><button data-a="casa">Menu</button></div></div>`,
  { bis: az.bis, cambia: az.cambia, casa: () => { lascia(); casa(); } }, () => { lascia(); casa(); }); if (n.length) setTimeout(() => clic('apri'), 700);
}

// ------------------------------------------------------------------ torneo e sopravvivenza
const mescola = <T>(a: T[]) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
function torneo() {
  const io0 = sciogli(posti[0][0]), tu = io0.id, spalla = posti[0][1].id ? distingui(io0, sciogli(posti[0][1], [tu])) : null, fila = mescola(FIGHTERS.filter((f) => !f.boss && f.id !== tu)).slice(0, 5).map((f) => f.id); fila.push('azrak'); const ar = mescola(ARENAS.filter((a) => a.id !== 'vuoto').map((a) => a.id)); let k = 0;
  const tab = () => { demo(); musica('menu');
    pagina('tabellone', `${testa(`Torneo · lotta ${k + 1} di 6`, '<button class="ok" data-a="via" data-s="via">Combatti!</button>')}<div class="scala">${fila.map((f, i) => `<div class="${i < k ? 'vinto' : i === k ? 'ora' : ''}" style="--c1:${ELEM[defOf(f).elem][1]};--c2:${ELEM[defOf(f).elem][2]}"><i data-f="${f}"></i><b>${i <= k || f !== 'azrak' ? defOf(f).name : '???'}</b><span>${i < k ? 'battuto' : i === k ? 'adesso' : i === 5 ? 'finale' : ''}</span></div>`).join('')}</div><p class="contro">${defDi(io0).name} contro <b>${defOf(fila[k]).name}</b>, ${defOf(fila[k]).title}. Si combatte in: ${arenaOf(k === 5 ? 'vuoto' : ar[k]).name}.</p>`, { via }, () => scelta('torneo'));
    ui.querySelectorAll<HTMLElement>('[data-f]').forEach((i) => i.append(volto(i.dataset.f as FighterId, 0, 56, 62, -1, 56))); };
  const via = () => { const o: Scelte = { modo: 'cpu', squadre: [[io0], [distingui(io0, { id: fila[k], sk: 0, st: k >= 3 && k < 5 ? 1 : 0 })]], aiuti: [spalla, k >= 3 && spalla ? { id: fila[(k + 2) % 5], sk: 0 } : null], arena: k === 5 ? 'vuoto' : ar[k], seed: seme(), need: 2, time: 90, armi: true, trappole: true, mods: {}, liv: Math.min(1, LIVELLI[sal.diff][1] - 0.12 + k * 0.07), mul1: k === 5 ? 1.05 : 1 };
    gioca(o, (e) => {
      if (e.win !== 0) return risultato(e, o, { bis: via, cambia: () => scelta('torneo'), bisT: 'Ritenta', cambiaT: 'Lascia il torneo' });
      if (++k < 6) return risultato(e, o, { bis: tab, cambia: () => scelta('torneo'), bisT: 'Prossima lotta', cambiaT: 'Lascia il torneo' });
      const nuovo = !sal.azrak; sal.azrak = true; sal.tornei++; sfida('torneo'); salva(); risultato(e, o, { bis: () => scelta('torneo'), cambia: modi, bisT: 'Nuovo torneo', cambiaT: 'Altre modalità', titolo: 'Campione!', sotto: nuovo ? 'Azrak è caduto. Adesso puoi giocare con lui.' : `Hai vinto ${sal.tornei} tornei.` });
    }, () => pausa(() => scelta('torneo'))); };
  tab();
}
function sopravvivenza() {
  const io0 = sciogli(posti[0][0]), tu = io0.id, tutta = defDi(io0).hp, spalla = posti[0][1].id ? distingui(io0, sciogli(posti[0][1], [tu])) : null; let n = 0, hp = tutta, ultimo: FighterId = tu;
  const via = () => { const l = caso(FIGHTERS.filter((f) => f.id !== ultimo && f.id !== tu && (!f.boss || n >= 9))).id; ultimo = l;
    const o: Scelte = { modo: 'cpu', squadre: [[io0], [{ id: l, sk: n % 3, st: n % 2 ? 1 : 0 }]], aiuti: [spalla, null], arena: caso(ARENAS).id, seed: seme(), need: 1, time: 90, armi: true, trappole: true, mods: {}, liv: Math.min(1, LIVELLI[sal.diff][1] * 0.7 + n * 0.05), mul1: 0.8 + Math.min(0.5, n * 0.04), hp0: hp, nota: `Avversario ${n + 1}` };
    gioca(o, (e) => {
      if (e.win === 0) { n++; hp = Math.min(tutta, e.hp + tutta * 0.25); if (n >= 5) sfida('soprav'); if (n > sal.record) sal.record = n; salva(); return risultato(e, o, { bis: via, cambia: () => scelta('soprav'), bisT: 'Avanti il prossimo', cambiaT: 'Basta così', titolo: `${n} battut${n === 1 ? 'o' : 'i'}!`, sotto: `Recuperi un po’ di vita: riparti dal ${Math.round((hp / tutta) * 100)}%.` }); }
      risultato(e, o, { bis: () => { n = 0; hp = tutta; via(); }, cambia: () => scelta('soprav'), bisT: 'Ricomincia', titolo: 'Finita', sotto: `Ne hai battuti ${n}. Record: ${sal.record}.` });
    }, () => pausa(() => scelta('soprav'))); };
  via();
}

// ------------------------------------------------------------------ sfide, comandi, opzioni
const SFIDE: [string, string, string][] = [['prima', 'Primo sangue', 'Vinci una lotta'], ['combo', 'Inarrestabile', 'Fai una combo da 8 colpi'], ['parate', 'Muro', '3 parate perfette in una lotta'], ['suprema', 'Gran finale', 'Chiudi una lotta con la suprema'], ['intatto', 'Intoccabile', 'Vinci senza subire danni'], ['filo', 'Per un pelo', 'Vinci con meno del 10% di vita'], ['torneo', 'Campione', 'Vinci il Torneo e batti Azrak'], ['soprav', 'Duro a morire', 'Batti 5 avversari in Sopravvivenza'], ['furia', 'Furia pura', 'Vinci a difficoltà Furia'], ['tutti', 'Maestro', 'Vinci con tutti i lottatori'], ['tutorial', 'A scuola', 'Finisci il tutorial'], ['storia', 'Fine della storia', 'Arriva a un finale'], ['prese', 'Lottatore vero', '3 prese in una lotta'], ['finale', 'Sipario', 'Chiudi col colpo finale'], ['zona', 'Porta di servizio', 'Combatti oltre una parete sfondata'], ['squadra', 'In coppia', 'Vinci una lotta 2 contro 2'], ['gigante', 'Ammazzagiganti', 'Abbatti un gigante'], ['giganti', 'Più in alto di tutti', 'Abbatti tutti e tre i giganti'], ['giorno', 'Puntuale', 'Prova la sfida del giorno'], ['crea', 'Fatto da me', 'Crea un lottatore'], ['online', 'Tra amici', 'Vinci una lotta online']];
function sfide() { demo(); pagina('sfide', `${testa('Sfide', `<span class="conto">${sal.sfide.length} / ${SFIDE.length}</span>`)}<div class="elenco">${SFIDE.map(([k, n, d]) => `<div class="${sal.sfide.includes(k) ? 'fatta' : ''}"><i></i><b>${n}</b><span>${d}</span></div>`).join('')}</div>`, {}, casa); }
function comandiHtml(q: Chi) {
  const t = tocco() && !gamepads(), d = defDi(q), r = (a: string, b: string, c = '') => `<li><b>${a}</b><span>${b}</span>${c ? `<small>${c}</small>` : ''}</li>`;
  return `<ul class="com">${t ? r('Leva', 'Muoviti; giù ti abbassi, su salti') + r('Leva due volte', 'Scatto in avanti o balzo indietro') : r('WASD o frecce', 'Muoviti, abbassati, salta') + r('Maiusc', 'Scatto (o due tocchi avanti)')}${r(t ? 'Pugno, Calcio' : 'F / J · G / K', 'Colpi; premi di seguito per una combo di tre')}${r('Giù + colpo', 'Montante o spazzata')}${r(t ? 'Para' : 'R / I', 'Parata; appena prima del colpo è perfetta e stordisce')}${r(t ? 'Presa' : 'E / U', 'Afferra e lancia, anche chi para', 'Se ti afferrano, premi subito Pugno per liberarti')}${r(t ? 'Magia' : 'H / L', nomeAb(d, d.s1), ABILITY[d.s1].desc)}${r('Giù + ' + (t ? 'Magia' : 'H / L'), nomeAb(d, d.s2), ABILITY[d.s2].desc)}${r(t ? 'Suprema' : 'T / O', d.supName, 'A energia piena: la mossa più forte')}${r(t ? 'Aiuto / Cambio' : 'Q / P', 'Chiama il compagno', 'In 2 contro 2 vi date il cambio')}${r(t ? 'Suprema' : 'T / O', 'Colpo finale: ' + FINALI[supDi(d)].nome, 'Quando l’avversario barcolla e appare FINISCILO')}</ul>`;
}
function aiuto(torna: () => void) {
  pagina('aiuto', `${testa('Comandi')}<div class="lista">${comandiHtml({ id: sal.tu, sk: 0 })}<p>${tocco() ? 'Puoi collegare anche un gamepad.' : '<b>In due sulla stessa tastiera:</b> il primo usa WASD con F G H R T E Q, il secondo le frecce con J K L I O U P.'} Gamepad: X pugno, Y calcio, B magia, A salto, R1 parata, L1 presa, R2 suprema, L2 aiuto.</p><p><b>Casse e lampioni:</b> raccoglili passandoci sopra. La cassa si lancia con Pugno, il lampione diventa una mazza.</p><p><b>Pareti:</b> un colpo forte le crepa, il secondo le sfonda e si continua di là. Saltando contro una parete ci rimbalzi.</p><p><b>Furia finale:</b> quando la vita sta per finire parte da sola, una volta per lotta: sei più veloce e più forte.</p><p>I colpi dati e presi riempiono l’energia. La barra piccola accanto è la guardia: se finisce, resti stordito. </p></div>`, {}, torna);
}
function opzioni(torna: () => void) {
  const S = (k: string, n: string, v: [string, unknown][]) => `<div class="voce"><label>${n}</label><div class="seg">${v.map(([t, x]) => `<button data-a="o" data-k="${k}" data-v='${JSON.stringify(x)}' class="${(sal as unknown as Record<string, unknown>)[k] === x ? 'su' : ''}">${t}</button>`).join('')}</div></div>`;
  const corpo = () => S('volFx', 'Effetti sonori', [['Muto', 0], ['Basso', 0.4], ['Medio', 0.8], ['Alto', 1]]) + S('volMus', 'Musica', [['Muta', 0], ['Bassa', 0.25], ['Media', 0.5], ['Alta', 0.9]]) + S('scossa', 'Scossa dello schermo', [['No', 0], ['Poca', 0.5], ['Piena', 1]]) + S('lampi', 'Lampi di luce', [['Sì', true], ['No', false]]) + S('replay', 'Replay del colpo finale', [['Sì', true], ['No', false]]) + (tocco() ? S('grandi', 'Tasti sullo schermo', [['Piccoli', 0.85], ['Normali', 1], ['Grandi', 1.15]]) + S('mancino', 'Leva', [['A sinistra', false], ['A destra', true]]) : '') + '<p class="crediti">Effetti in pixel art: Sprite Fusion (Hugo Duprez) e Patch, licenza MIT. <a href="./licenza-pixelfx.txt" target="_blank" rel="noopener">Testo della licenza</a></p>';
  pagina('opzioni' + (P && P.o.modo !== 'demo' ? ' velo' : ''), `${testa('Opzioni')}<div class="lista voci">${corpo()}</div>`, { o: (b) => { (sal as unknown as Record<string, unknown>)[b.dataset.k!] = JSON.parse(b.dataset.v!); salva(); volumi(sal.volFx, sal.volMus); if (P) { P.stage.gusti.scossa = sal.scossa; P.stage.gusti.lampi = sal.lampi; } $('.voci').innerHTML = corpo(); } }, torna);
}

// ------------------------------------------------------------------ online
let link: Link | null = null, annulla: (() => void) | null = null, ospite = false;
interface Io { ch: Chi; due: Chi | null; p: boolean; id: string; nome: string }
const miei: [Sel, Sel] = [S(sal.tu, sal.tuS), S(sal.spalla)];
let pronto = false, lui: Io | null = null, reg: Regole | null = null, partita = 0, rifai: () => void = () => {}, inLotta = false, ultimoVia: Extract<Msg, { t: 'via' }> | null = null;
const io = (): Io => ({ ch: chiDi(miei[0]) ?? { id: 'kael', sk: 0 }, due: chiDi(miei[1]), p: pronto, id: sal.mio, nome: sal.nome });
const amico = () => (lui?.nome || 'Il tuo amico');
function lascia() { annulla?.(); annulla = null; if (link) { const l = link; link = null; l.onClose = l.onMsg = l.onWobble = () => {}; l.close(); } lui = null; inLotta = false; document.querySelector('.rete')?.remove(); }
let invito = false;
function online() {
  demo(); musica('menu'); lascia();
  pagina('online', `${testa('Gioca online')}<div class="due"><section><h3>Crea una partita</h3><p>Ricevi un codice di quattro lettere da mandare al tuo amico.</p><button class="ok" data-a="crea" data-s="ok">Crea</button></section><section><h3>Entra con un codice</h3><p>Scrivi le lettere che ti ha mandato.</p><form><input maxlength="4" autocapitalize="characters" autocomplete="off" autocorrect="off" spellcheck="false" placeholder="ABCD" aria-label="Codice" /><button class="ok">Entra</button></form></section></div><div class="chiamo"><label for="nome">Come ti chiami?</label><input id="nome" class="nomec" maxlength="12" value="${sal.nome}" placeholder="Il tuo nome" autocomplete="off" spellcheck="false" /></div><p class="stato"></p>`, { crea }, casa);
  $<HTMLInputElement>('#nome').onchange = (e) => { const x = e.target as HTMLInputElement; x.value = sal.nome = pulito(x.value, 12); salva(); };
  const f = $('form') as unknown as HTMLFormElement, i = $<HTMLInputElement>('form input'); i.oninput = () => { i.value = i.value.toUpperCase().replace(/[^A-Z]/g, ''); };
  const q = new URLSearchParams(location.search).get('codice'); if (q) i.value = q.slice(0, 4).toUpperCase();
  f.onsubmit = async (e) => {
    e.preventDefault(); const st = $('.stato'); if (i.value.length < 4) { clic('no'); st.textContent = 'Il codice ha quattro lettere.'; return; }
    clic('ok'); i.blur(); annulla?.(); st.textContent = 'Mi collego…'; const c = i.value;
    const r = joinGame(c, (s) => { if (st.isConnected) st.textContent = s === 'offline' ? 'Non riesco a raggiungere il server. Controlla internet: continuo a provare…' : s === 'assente' ? `Non trovo la partita ${c}. Se le lettere sono giuste, il tuo amico deve riaprire il gioco: continuo a cercare…` : 'Ci sono quasi…'; }); annulla = r.cancel;
    try { const l = await r.link; if (!st.isConnected || annulla !== r.cancel) { l.close(); return; } annulla = null; ospite = true; collega(l); } catch (x) { if (!st.isConnected || annulla !== r.cancel) return; annulla = null; clic('no'); st.textContent = x instanceof Error ? x.message : 'Collegamento non riuscito.'; }
  };
  // chi arriva dal link dell'amico entra da solo
  if (q && !invito) { invito = true; if (i.value.length === 4) f.requestSubmit(); }
}
async function crea() {
  const st = $('.stato'); st.textContent = 'Preparo la partita…'; ui.querySelectorAll('button').forEach((b) => { if (!b.classList.contains('ind')) b.disabled = true; });
  let via = false; annulla = () => { via = true; };
  try {
    const h = await hostGame((l) => { if (via) { l.close(); return; } annulla = null; ospite = false; collega(l); });
    if (via) { h.cancel(); return; } annulla = () => { via = true; h.cancel(); };
    const url = `${location.origin}${location.pathname}?codice=${h.code}`;
    pagina('online aspetta', `${testa('La tua partita')}<div class="codice"><p>Manda questo codice al tuo amico</p><b>${h.code}</b><button data-a="manda">Condividi il link</button><p class="pic">Aspetto che si colleghi… Se esci per mandare il codice, poi torna qui.</p></div>`, { manda: () => void condividi(`Ti sfido a Furia! Codice ${h.code}`, url) }, online);
  } catch (x) { if (!via) { online(); avviso(x instanceof Error ? x.message : 'Collegamento non riuscito.'); } }
}
function collega(l: Link) {
  link = l; partita = 0; ultimoVia = null; lui = null; reg = null; inLotta = false; if (chiDi(miei[0])?.id === 'azrak' && !sal.azrak) miei[0] = S('kael'); pronto = false;
  l.onMsg = messaggio;
  l.onWobble = (v) => { let r = document.querySelector<HTMLElement>('.rete'); if (v && !r) { r = document.createElement('div'); r.className = 'rete'; r.textContent = 'Collegamento caduto: sto riprovando…'; document.body.append(r); } if (!v) { r?.remove(); mandaIo(); if (!ospite) { link?.send({ t: 'reg', r: regole() }); if (inLotta && ultimoVia) link?.send(ultimoVia); } } };
  l.onClose = () => { document.querySelector('.rete')?.remove(); link = null; const c = inLotta || ui.classList.contains('sala') || ui.classList.contains('ris'); lascia(); if (c) { P?.chiudi(); P = null; online(); avviso('Il tuo amico è uscito.'); } };
  sala(); mandaIo(); if (!ospite) l.send({ t: 'reg', r: regole() });
}
const regole = (): Regole => ({ arena: (ARENAS.some((a) => a.id === sal.arena) ? sal.arena : 'tetti') as ArenaId, need: sal.need, time: sal.time, armi: sal.armi, trappole: sal.trappole, mods: { ...mods }, f: formatoOn, boss: bossDue });
let formatoOn: Formato = '1'; const forma = (): Formato => (ospite ? reg?.f ?? '1' : formatoOn);
const mandaIo = () => { const q = io(); link?.send({ t: 'io', v: VERSIONE, ...q }); };
const regoleBuone = (r: Regole) => !!r && ARENAS.some((a) => a.id === r.arena) && ['1', '2', 'g'].includes(r.f) && BOSS.some((b) => b.id === r.boss);
function messaggio(m: Msg) {
  switch (m.t) {
    case 'i': case 'st': if (P?.o.gara === m.p) P?.roll?.receive(m); break;
    case 'io': { if (m.v !== VERSIONE) avviso('Avete due versioni diverse del gioco: ricaricate la pagina tutti e due.'); const ch = chiBuono(m.ch); if (!ch) break; lui = { ch, due: m.due ? chiBuono(m.due) : null, p: !!m.p && m.v === VERSIONE, id: /^[a-z0-9]{12}$/.test(String(m.id)) ? m.id : '', nome: typeof m.nome === 'string' ? pulito(m.nome, 12) : '' }; if (lui.id) { const a = (sal.amici[lui.id] ??= { n: '', v: 0, p: 0 }); if (lui.nome) a.n = lui.nome; } rifai(); parti(); break; }
    case 'reg': if (ospite && regoleBuone(m.r)) { reg = m.r; rifai(); } break;
    case 'via': { if (!ospite || ultimoVia?.n === m.n || !regoleBuone(m.r) || !Array.isArray(m.squadre) || m.squadre.length !== 2) break; const sq = m.squadre.map((l) => (Array.isArray(l) ? l.slice(0, 2).map(chiBuono) : [])), n = m.r.f === '2' ? 2 : 1; if (sq.some((l) => l.length !== n || l.some((c) => !c))) break; lotta({ ...m, squadre: sq as [Chi[], Chi[]], aiuti: [0, 1].map((i) => (m.aiuti?.[i] ? chiBuono(m.aiuti[i]) : null)) as [Chi | null, Chi | null] }); break; }
    case 're': if (Number.isInteger(m.n) && FACCINE[m.n]) fumetto(ospite ? 0 : 1, m.n); break;
    case 'sala': if (inLotta) { inLotta = false; pronto = false; P?.chiudi(); P = null; sala(); mandaIo(); avviso(`${amico()} vuole tornare alla sala.`); } break;
  }
}
/** chi ospita dà il via quando sono pronti tutti e due */
function parti() {
  if (ospite || !link || inLotta || !pronto || !lui?.p) return; const a = io(), r = regole(), b = distingui(a.ch, lui.ch), due = (q: Chi | null, no: Chi[]): Chi => no.reduce((x, y) => distingui(y, x), q ?? sciogli(S('caso'), no.map((x) => x.id)));
  let squadre: [Chi[], Chi[]] = [[a.ch], [b]], aiuti: [Chi | null, Chi | null] = [a.due, lui.due]; if (r.f === '2') { const a2 = due(a.due, [a.ch, b]); squadre = [[a.ch, a2], [b, due(lui.due, [a.ch, b, a2])]]; aiuti = [null, null]; }
  const m: Extract<Msg, { t: 'via' }> = { t: 'via', n: ++partita, seed: seme(), squadre, aiuti, r }; link.send(m); lotta(m);
}
let fumT = [0, 0];
/** la faccina appare sotto le barre di chi la manda */
function fumetto(i: number, n: number) {
  if (!P || P.o.modo !== 'online') return; const b = P.o.boss && i !== (P.o.me ?? 0) ? 1 : P.o.boss ? 0 : i, f = box.querySelector<HTMLElement>(`.fumetto.f${b}`); if (!f) return; f.innerHTML = ''; f.append(faccina(n), Object.assign(document.createElement('span'), { textContent: FACCINE[n][0] })); f.classList.remove('su'); void f.offsetWidth; f.classList.add('su'); clic('tic'); const st = P.stage, c = st.cima; st.cima = 0.4; clearTimeout(fumT[b]); fumT[b] = window.setTimeout(() => { f.classList.remove('su'); if (!box.querySelector('.fumetto.su')) st.cima = P?.o.boss ? 0.33 : P?.o.nota ? 0.29 : 0.24; }, 2600); void c;
}
function reazioni() {
  const r = document.createElement('div'); r.className = 'reaz'; r.innerHTML = `<button aria-label="Faccine"></button><div class="scelte">${FACCINE.map(([t], i) => `<button data-n="${i}"><span>${t}</span></button>`).join('')}</div>`; r.querySelector('button')!.append(faccina(0, 2)); r.querySelectorAll<HTMLElement>('[data-n]').forEach((b) => b.prepend(faccina(Number(b.dataset.n), 2)));
  let ult = 0; r.onclick = (e) => { const b = (e.target as HTMLElement).closest('button'); if (!b) return; if (b.dataset.n === undefined) { P!.stage.menu = r.classList.toggle('su'); return; } r.classList.remove('su'); P!.stage.menu = false; if (performance.now() - ult < 1200) return; ult = performance.now(); const n = Number(b.dataset.n); link?.send({ t: 're', n }); fumetto(ospite ? 1 : 0, n); };
  box.append(r, ...[0, 1].map((i) => Object.assign(document.createElement('div'), { className: `fumetto f${i} ${P?.o.boss ? 'gg' : ''}` })));
}
function lotta(m: Extract<Msg, { t: 'via' }>) {
  inLotta = true; ultimoVia = m; pronto = false; if (lui) lui.p = false; rifai = () => {}; const l = link!, me = ospite ? 1 : 0, chi = lui?.id ?? '';
  const campo = m.r.f === 'g' ? campoGigante(m.r.boss, 1) : { arena: m.r.arena, need: m.r.need, time: m.r.time, armi: m.r.armi, trappole: m.r.trappole };
  const o: Scelte = { modo: 'online', squadre: m.squadre, aiuti: m.aiuti, seed: m.seed, ...campo, mods: m.r.f === 'g' ? {} : m.r.mods, me, link: l, gara: m.n };
  gioca(o, (e) => { inLotta = false; if (chi && !o.boss && e.win >= 0) { const a = sal.amici[chi]; if (a) { if (e.win === me) a.v++; else a.p++; } } risultato(e, o, { bis: () => { pronto = true; sala(); mandaIo(); parti(); }, cambia: () => { sala(); mandaIo(); }, cambiaT: 'Torna alla sala', sotto: o.boss ? undefined : conto() || undefined }); }, () => pausa(() => { link?.send({ t: 'sala' }); inLotta = false; pronto = false; P?.chiudi(); P = null; sala(); mandaIo(); }));
  reazioni();
}
/** vittorie contro questo amico, da sempre */
const conto = () => { const a = lui?.id ? sal.amici[lui.id] : null; return a && a.v + a.p ? `Con ${a.n || 'questo amico'}: ${a.v} ${a.v === 1 ? 'vinta' : 'vinte'}, ${a.p} ${a.p === 1 ? 'persa' : 'perse'}.` : ''; };
function sala() {
  demo(); musica('menu'); let posto = 0;
  pagina('sala', `${testa('Sala', `<span class="conto">Codice ${link?.code ?? ''}</span><button class="ok pronto" data-a="pronto" data-s="ok">Pronto!</button>`)}<div class="tre"><section class="pan p0"><em>Tu</em><div class="posti"></div><div class="fig"></div><div class="tinte"></div><div class="info"></div></section>
  <div class="mezzo"><div class="linguette"><button data-a="tab" data-k="l">Lottatore</button><button data-a="tab" data-k="r">Arena e regole</button></div><div class="cont"></div></div>
  <section class="pan p1"><em></em><div class="fig"></div><div class="info"></div><p class="punteggio"></p></section></div>`, {
    tab: (b) => { tab = b.dataset.k!; cont(); }, po: (b) => { posto = Number(b.dataset.c![1]); tab = 'l'; cont(); }, ch: (b) => { const id = b.dataset.id!; if (chiuso(id)) return; miei[posto] = S(id); cambio(); },
    col: (b) => { const i = Number(b.dataset.c![1]), c = chiDi(miei[posto]); if (!c) return; if (!haColore(c.id, i)) return coloreNo(c.id, i); miei[posto].sk = i; cambio(); }, sti: (b) => { miei[posto].st = Number(b.dataset.c![1]) as 0; cambio(); },
    ar: (b) => { sal.arena = b.dataset.id!; salva(); regoleNuove(); segnaArena(); }, r: (b) => { regolaClic(b); regoleNuove(); cont(); }, m: (b) => { const k = b.dataset.k as keyof Mods; mods[k] = !mods[k]; regoleNuove(); cont(); },
    fo: (b) => { formatoOn = b.dataset.k as Formato; regoleNuove(); cont(); }, bo: (b) => { bossDue = b.dataset.id as BossId; regoleNuove(); cont(); },
    pronto: () => { pronto = !pronto; mandaIo(); segna(); parti(); },
  }, () => { lascia(); online(); });
  let tab = 'l'; const F = [...ui.querySelectorAll<HTMLElement>('.fig')].map((b, i) => new Figura(b, i ? -1 : 1)); smonta = () => { F.forEach((f) => f.via()); rifai = () => {}; };
  const cambio = () => { pronto = false; const c = miei[0]; if (FIGHTERS.some((f) => f.id === c.id)) { sal.tu = c.id as FighterId; sal.tuS = c.sk; } salva(); mandaIo(); segna(); }, regoleNuove = () => { pronto = false; link?.send({ t: 'reg', r: regole() }); mandaIo(); segna(); };
  const cont = () => {
    const c = $('.cont'), pos = c.querySelector('.regole')?.scrollTop ?? 0, M = (r: Regole) => MODS.filter(([k]) => r.mods?.[k]).map(([, n]) => ` · ${n}`).join('');
    if (tab === 'l') { c.innerHTML = grigliaHtml(posto === 1 && forma() !== '2', false); visiGriglia(c); }
    else if (ospite) { const r = reg, b = r && BOSS.find((x) => x.id === r.boss)!; c.innerHTML = r ? `<div class="regole letta"><p>Le regole le sceglie chi ha creato la partita.</p><h3>${F_NOMI.find(([k]) => k === r.f)![1]}</h3>${r.f === 'g' ? `<p>Voi due contro <b>${b!.name}</b>, ${b!.title}.</p>` : `<h3>${arenaOf(r.arena).name}</h3><p>${arenaOf(r.arena).note}</p><p>${r.need} round da vincere · ${r.time} secondi<br>Armi: ${r.armi ? 'sì' : 'no'} · Trappole: ${r.trappole ? 'sì' : 'no'}${M(r)}</p>`}</div>` : '<div class="regole letta"><p>Aspetto le regole…</p></div>'; }
    else { c.innerHTML = `<div class="regole"><div class="seg">${F_NOMI.map(([k, n]) => `<button data-a="fo" data-k="${k}" class="${formatoOn === k ? 'su' : ''}">${n}</button>`).join('')}</div>${formatoOn === 'g' ? `<div class="carte tre-carte">${giganteHtml()}</div>` : `<div class="stacco"></div>${areneHtml()}${regoleHtml(false)}`}</div>`; if (formatoOn === 'g') { giganteVisi(); ui.querySelectorAll<HTMLElement>('[data-a=bo]').forEach((x) => x.classList.toggle('preso', x.dataset.id === bossDue)); } else { miniature(); segnaArena(); } c.querySelector('.regole')!.scrollTop = pos; }
    segna();
  };
  const segna = () => {
    const f = forma(), q = miei[posto], c = chiDi(q), [a, b] = [$('.p0'), $('.p1')]; F[0].mostra(c); F[1].mostra(lui?.ch ?? null); coloraPan(a, c); coloraPan(b, lui?.ch ?? null); a.classList.toggle('pronti', pronto); b.classList.toggle('pronti', !!lui?.p); $('em', b).textContent = amico();
    $('.posti', a).innerHTML = etichette(f).map((t, k) => `<button data-a="po" data-c="0${k}" class="${k === posto ? 'su' : ''}"><small>${t}</small>${nomeSel(miei[k])}</button>`).join('');
    $('.info', a).innerHTML = q.id ? mosse(c) : '<h3>Nessuno</h3><p class="tit">Combatti senza aiuto.</p>'; $('.info', b).innerHTML = lui ? `<h3>${defDi(lui.ch).name}</h3><p class="tit">${lui.due ? `${f === '2' ? 'con' : 'aiuto:'} ${defDi(lui.due).name}<br>` : ''}${lui.p ? 'È pronto!' : 'Sta scegliendo…'}</p>` : '<p class="tit">Si sta collegando…</p>'; $('.punteggio', b).textContent = conto();
    $('.tinte', a).innerHTML = tinteHtml(0, q, false);
    ui.querySelectorAll<HTMLElement>('.griglia [data-id]').forEach((x) => x.classList.toggle('t0', x.dataset.id === q.id)); ui.querySelectorAll<HTMLElement>('.linguette button').forEach((x) => x.classList.toggle('su', x.dataset.k === tab)); const p = $('.pronto'); p.textContent = pronto ? 'Aspetto l’amico…' : 'Pronto!'; p.classList.toggle('att', pronto);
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
