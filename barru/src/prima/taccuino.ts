// Il Taccuino di Barrù (missioni, albero, zaino, armi, cataloghi, trofei) e i banchi dei mercanti:
// carta, inchiostro e linguette. La pagina resta ferma: scorre solo l'elenco.
import { COMBO } from './combo';
import { PAESI, fama, grado } from './fama';
import { h } from '../ui/dom';
import { play } from '../audio';
import type { Profile } from '../game/save';
import { ITEM_BY_ID, KIND_LABEL, countItem } from '../game/items';
import { ARMA_BY_ID, weaponPerks, type ArmaDef } from '../game/weapons';
import { RARITY_LABEL } from '../game/heroes';
import { BESTIARY, dimora, knowledge, lore, statsAt, TROPHIES } from '../game/bestiary';
import { FISH, FISH_DEF, fmtKg } from '../game/fish';
import { FAME_CAP, NPCS, progressLabel, QUESTS, tracked, xpToNext } from '../game/quests';
import { REGIONS } from '../game/overworld';
import { armaRitratto, enemyFace, personaRitratto } from '../render/portraits';
import { itemIcon } from '../ui/icons';
import { ARMI_BARRU } from './armi';
import { ARTE, dimentica, imparati, impara, NODI, perche, prezzoOblio, RAMI, type Nodo } from './albero';
import { BANCO_NOME, PERSONE, type Persona } from './gente';
import { acquista, compra, merce, vendi, type Venduta, type Voce } from './mercanti';
import { iconaSegno } from './segni';
import { BELVEDERI, STRANEZZE } from './vita';

export type Pagina = 'missioni' | 'albero' | 'zaino' | 'armi' | 'creature' | 'persone' | 'pesci' | 'luoghi' | 'segni' | 'borghi' | 'trofei';
const PAGINE: [Pagina, string][] = [['missioni', 'Missioni'], ['albero', 'Albero'], ['zaino', 'Zaino'], ['armi', 'Armi'], ['creature', 'Creature'], ['persone', 'Persone'], ['pesci', 'Pesci'], ['luoghi', 'Luoghi'], ['segni', 'Segni'], ['borghi', 'Borghi'], ['trofei', 'Trofei']];
export interface TaccuinoHooks {
  salva(): void;
  segui(id: string): void;
  mappa(): void;
  impugna(id: string): void;
  cambiata(): void;
  /** usa un oggetto dallo zaino: null se è andata, sennò il perché */
  usa(id: string): string | null;
  premio(id: string): string;
  chiudi(): void;
}
const COL_RAR: Record<string, string> = { comune: '#6b6250', rara: '#2a6a9a', epica: '#7a3aa8', leggendaria: '#b06a08' };
type Figlio = Parameters<typeof h>[2];
const img = (src: string, c = '') => h('img', { src, alt: '', class: c });
const soldi = (n: number) => h('span', { class: 'tq-soldi' }, h('i', { 'aria-hidden': 'true' }), String(n));

/** La cornice: linguette a sinistra, titolo, elenco che scorre e dettaglio fermo. */
function libro(ui: HTMLElement, nome: string, chiudi: () => void) {
  const corpo = h('div', { class: 'tq-corpo' }), lati = h('nav', { class: 'tq-lati', 'aria-label': 'Pagine' });
  const x = h('button', { class: 'tq-x', type: 'button', 'aria-label': 'Chiudi' }, '✕');
  const box = h('div', { class: 'modal-back tq-back' }, h('div', { class: 'tq', role: 'dialog', 'aria-label': nome }, lati, corpo, x));
  const via = () => {
    window.removeEventListener('keydown', tasti, true);
    box.remove();
    play('tap');
    chiudi();
  };
  const tasti = (e: KeyboardEvent) => {
    if (e.key !== 'Escape') return;
    e.preventDefault();
    e.stopPropagation();
    via();
  };
  x.addEventListener('click', via);
  box.addEventListener('pointerdown', (e) => e.stopPropagation());
  window.addEventListener('keydown', tasti, true);
  ui.append(box);
  return { box, corpo, lati, via };
}
/** Un foglio con testata, elenco (scorre) e una scheda a destra (ferma). */
function foglio(corpo: HTMLElement, titolo: string, sotto: Figlio, elenco: HTMLElement[], scheda: HTMLElement | null, c = '') {
  const vecchio = corpo.querySelector<HTMLElement>('.tq-lista'), su = corpo.dataset.titolo === titolo ? vecchio?.scrollTop ?? 0 : 0;
  corpo.dataset.titolo = titolo;
  const l = h('div', { class: `tq-lista ${c}` }, elenco);
  corpo.replaceChildren(h('header', { class: 'tq-testa' }, h('h2', null, titolo), h('span', null, sotto)), h('div', { class: `tq-due${scheda ? '' : ' uno'}` }, l, scheda ? h('aside', { class: 'tq-scheda' }, scheda) : null));
  l.scrollTop = su;
}
const riga = (attiva: boolean, fai: () => void, ...f: Figlio[]) => h('button', { class: `tq-riga${attiva ? ' on' : ''}`, type: 'button', onclick: () => (play('tap'), fai()) }, f as never);
const casella = (attiva: boolean, ignota: boolean, src: string, nome: string, fai: () => void, nota?: Figlio) =>
  h('button', { class: `tq-casella${attiva ? ' on' : ''}${ignota ? ' ignota' : ''}`, type: 'button', 'aria-label': ignota ? 'Sconosciuto' : nome, onclick: () => (play('tap'), fai()) }, img(src), h('small', null, ignota ? '???' : nome), nota ?? null);

function schedaArma(a: ArmaDef, ...azioni: Figlio[]) {
  return h('div', { class: 'tq-s' }, img(armaRitratto(a.id), 'arma'), h('h3', { style: { color: COL_RAR[a.rarity] } }, a.name), h('p', { class: 'tq-nota' }, `Arma ${RARITY_LABEL[a.rarity].toLowerCase()}`), h('ul', null, ...weaponPerks(a).map((t) => h('li', null, t))), h('p', { class: 'tq-lore' }, a.lore), ...(azioni as never[]));
}
const btn = (t: string, fai: () => void, no = false, c = '') => h('button', { class: `tq-btn ${c}`, type: 'button', disabled: no, onclick: () => fai() }, t);
function dove(a: ArmaDef): string {
  const f = a.from as { kind: string; fame?: number; quest?: string };
  return f.kind === 'negozio' ? `In vendita dagli armaioli dal livello ${f.fame}` : f.kind === 'missione' ? 'Premio di una missione' : f.kind === 'boss' ? 'La custodisce un signore della regione' : 'Nascosta: nessuna mappa la segna';
}

export function taccuino(ui: HTMLElement, p: Profile, inizio: Pagina, k: TaccuinoHooks) {
  let pag = inizio, scelta = '', nota = '';
  const L = libro(ui, 'Taccuino di Barrù', k.chiudi);
  const tasti = PAGINE.map(([id, n]) => {
    const b = h('button', { type: 'button', onclick: () => ((pag = id), (scelta = ''), (nota = ''), play('tap'), disegna()) }, n);
    L.lati.append(b);
    return [id, b] as const;
  });
  const sc = (id: string) => ((scelta = id), (nota = ''), disegna());
  const PAG: Record<Pagina, () => void> = {
    missioni() {
      const att = QUESTS.filter((q) => p.quests[q.id] && p.quests[q.id].s !== 'fatta').sort((a, b) => Number(!!b.main) - Number(!!a.main)), fat = QUESTS.filter((q) => p.quests[q.id]?.s === 'fatta').reverse();
      const seg = tracked(p, p.track), q = [...att, ...fat].find((v) => v.id === scelta) ?? seg ?? att[0] ?? fat[0];
      const r = (v: (typeof QUESTS)[number]) => riga(v === q, () => sc(v.id), h('b', null, v.main ? `★ ${v.title}` : v.title), h('small', null, progressLabel(v, p.quests[v.id])));
      let s: HTMLElement | null = null;
      if (q) {
        const st = p.quests[q.id], passi = q.objective.kind === 'passi' ? q.objective.passi : [], ora = st.s === 'attiva' ? st.passo ?? 0 : passi.length;
        s = h('div', { class: 'tq-s' }, h('h3', null, q.title), h('p', { class: 'tq-nota' }, `Da ${NPCS[q.giver].name} · livello ${q.level}`), h('p', { class: 'tq-lore' }, st.s === 'fatta' ? q.done : st.s === 'pronta' ? `Fatto. Torna da ${NPCS[q.giver].name}.` : q.progress),
          h('ol', { class: 'tq-passi' }, ...passi.slice(0, ora + 1).map((x, i) => h('li', { class: i < ora ? 'ok' : '' }, x.label))),
          st.s !== 'fatta' ? h('div', { class: 'tq-azioni' }, btn(q === seg ? 'La stai seguendo' : 'Segui', () => (k.segui(q.id), play('tap'), disegna()), q === seg), btn('Mappa', () => (L.via(), k.mappa()))) : null);
      }
      foglio(L.corpo, 'Missioni', `${fat.length} compiute su ${QUESTS.length}`, [...att.map(r), ...(fat.length ? [h('h4', null, 'Compiute')] : []), ...fat.map(r), ...(!att.length && !fat.length ? [h('p', { class: 'tq-vuoto' }, 'Ancora niente. Parla con chi ha un «!» sopra la testa.')] : [])], s);
    },
    albero() {
      const im = imparati(p), n = NODI.find((v) => v.id === scelta) ?? NODI.find((v) => !im.includes(v.id) && !perche(p, v.id)) ?? NODI[0], no = perche(p, n.id), mio = im.includes(n.id), R = RAMI.find((r) => r.id === n.ramo)!;
      const nodo = (v: Nodo) => {
        const ha = im.includes(v.id), b = h('button', { class: `tq-nodo${ha ? ' mio' : ''}${!ha && !perche(p, v.id) ? ' pronto' : ''}${v === n ? ' on' : ''}`, type: 'button', 'aria-label': v.name, onclick: () => (play('tap'), sc(v.id)) });
        if (v.arte) b.innerHTML = iconaSegno(ARTE[v.arte].segno);
        else b.textContent = ['I', 'II', 'III', 'IV', 'V', 'VI'][v.g];
        return b;
      };
      const rami = RAMI.map((r) => h('div', { class: 'tq-ramo', style: { '--rc': r.color } }, h('div', null, h('b', null, r.name), h('small', null, r.motto)), ...NODI.filter((v) => v.ramo === r.id).map(nodo)));
      const arte = n.arte ? ARTE[n.arte] : null, ic = arte ? h('div', { class: 'tq-segno' }) : null;
      if (ic && arte) ic.innerHTML = iconaSegno(arte.segno);
      foglio(L.corpo, 'Albero di Barrù', `${p.points} punti da spendere`, rami, h('div', { class: 'tq-s', style: { '--rc': R.color } }, ic, h('h3', null, n.name), h('p', { class: 'tq-nota' }, `${R.name} · costa ${n.costo} ${n.costo > 1 ? 'punti' : 'punto'}`), h('p', null, n.desc), arte ? h('p', { class: 'tq-lore' }, `${arte.come}. Riposa ${arte.cd} secondi.`) : null,
        h('div', { class: 'tq-azioni' }, btn(mio ? 'Imparato' : no ?? 'Impara', () => {
          if (impara(p, n.id)) return;
          play('altare');
          k.cambiata();
          k.salva();
          disegna();
        }, mio || !!no))), 'albero');
    },
    zaino() {
      const visti = [...new Set(p.inv.map((s) => s.id))].filter((id) => ITEM_BY_ID[id]).sort((a, b) => Number(ITEM_BY_ID[b].kind === 'gingillo') - Number(ITEM_BY_ID[a].kind === 'gingillo'));
      const o = ITEM_BY_ID[visti.includes(scelta) ? scelta : visti[0]];
      const cat = (t: string, f: (id: string) => boolean) => {
        const l = visti.filter(f);
        return l.length ? [h('h4', null, t), ...l.map((id) => casella(o?.id === id, false, itemIcon(id), ITEM_BY_ID[id].name, () => sc(id), h('em', null, `×${countItem(p.inv, id)}`)))] : [];
      };
      const usabile = o && (o.kind === 'cibo' || o.kind === 'bevanda' || o.kind === 'pozione') && !o.raw;
      foglio(L.corpo, 'Zaino', soldi(p.coins), visti.length ? [...cat('Gingilli', (id) => ITEM_BY_ID[id].kind === 'gingillo'), ...cat('Pesci', (id) => !!FISH_DEF[id]), ...cat('Tutto il resto', (id) => ITEM_BY_ID[id].kind !== 'gingillo' && !FISH_DEF[id])] : [h('p', { class: 'tq-vuoto' }, 'Vuoto. Pesa pochissimo, almeno.')],
        o ? h('div', { class: 'tq-s' }, img(itemIcon(o.id), 'pix'), h('h3', null, o.name), h('p', { class: 'tq-nota' }, FISH_DEF[o.id] ? 'Pesce' : KIND_LABEL[o.kind]), h('p', { class: 'tq-lore' }, o.desc), o.kind === 'gingillo' ? h('p', null, 'Non serve a niente. A un mercante sì: ', soldi(o.price)) : null, nota ? h('p', { class: 'tq-avviso' }, nota) : null,
          usabile ? h('div', { class: 'tq-azioni' }, btn('Usa', () => { nota = k.usa(o.id) ?? ''; if (!nota) play('pozione'); disegna(); })) : null) : null, 'griglia');
    },
    armi() {
      const m = p.heroes.barru?.arma, a = ARMA_BY_ID[scelta] ?? ARMA_BY_ID[m ?? ''] ?? ARMI_BARRU[0], mia = p.armi.includes(a.id);
      const l = [...ARMI_BARRU].sort((x, y) => Number(p.armi.includes(y.id)) - Number(p.armi.includes(x.id)));
      foglio(L.corpo, 'Armi', `${p.armi.length} su ${ARMI_BARRU.length}`, l.map((v) => casella(v === a, !p.armi.includes(v.id), armaRitratto(v.id), v.name, () => sc(v.id), v.id === m ? h('em', null, 'in mano') : null)),
        mia ? schedaArma(a, h('div', { class: 'tq-azioni' }, btn(a.id === m ? 'In mano' : 'Impugna', () => (k.impugna(a.id), play('equip'), disegna()), a.id === m))) : h('div', { class: 'tq-s' }, img(armaRitratto(a.id), 'arma buia'), h('h3', null, '???'), h('p', { class: 'tq-lore' }, dove(a))), 'griglia');
    },
    creature() {
      const l = BESTIARY, noti = l.filter((e) => p.bestiario[e.id] > 0), e = l.find((v) => v.id === scelta) ?? noti[0] ?? l[0], n = p.bestiario[e.id] ?? 0, g = knowledge(n, !!e.boss), s = statsAt(e);
      foglio(L.corpo, 'Creature', `${noti.length} su ${l.length}`, l.map((v) => casella(v === e, !p.bestiario[v.id], enemyFace(v.id), v.name, () => sc(v.id), p.bestiario[v.id] ? h('em', null, `×${p.bestiario[v.id]}`) : null)),
        g ? h('div', { class: 'tq-s' }, img(enemyFace(e.id), 'viso'), h('h3', null, e.name), h('p', { class: 'tq-nota' }, `${e.boss ? 'Signore della regione · ' : ''}${dimora(e.id)}`), h('p', null, `Sconfitti: ${n}`), g > 1 ? h('p', null, `Vita ${s.hp} · Attacco ${s.atk}`) : h('p', { class: 'tq-nota' }, 'A 5 vittorie ne saprai di più'), g > 2 ? h('p', { class: 'tq-lore' }, lore(e)) : g > 1 ? h('p', { class: 'tq-nota' }, 'A 25 vittorie ne scoprirai il punto debole') : null)
          : h('div', { class: 'tq-s' }, img(enemyFace(e.id), 'viso buia'), h('h3', null, '???'), h('p', { class: 'tq-lore' }, `Si dice viva qui: ${dimora(e.id)}.`)), 'griglia');
    },
    persone() {
      const so = p.conosciuti ?? [], q = PERSONE.find((v) => v.id === scelta) ?? PERSONE.find((v) => so.includes(v.id)) ?? PERSONE[0], ok = so.includes(q.id);
      foglio(L.corpo, 'Persone', `${so.length} su ${PERSONE.length}`, PERSONE.map((v) => casella(v === q, !so.includes(v.id), personaRitratto(v.id), v.name, () => sc(v.id))),
        h('div', { class: 'tq-s' }, img(personaRitratto(q.id), ok ? 'viso' : 'viso buia'), h('h3', null, ok ? q.name : '???'), h('p', { class: 'tq-nota' }, ok ? `${q.title} · ${REGIONS[q.paese].name}` : REGIONS[q.paese].name), h('p', { class: 'tq-lore' }, ok ? q.scheda : 'Non ci hai ancora parlato.')), 'griglia');
    },
    pesci() {
      const f = FISH.find((v) => v.id === scelta) ?? FISH.find((v) => p.pesca[v.id] > 0) ?? FISH[0], n = p.pesca[f.id] ?? 0, o = ITEM_BY_ID[f.id];
      foglio(L.corpo, 'Pesci', `${FISH.filter((v) => p.pesca[v.id] > 0).length} su ${FISH.length}`, FISH.map((v) => casella(v === f, !p.pesca[v.id], itemIcon(v.id), ITEM_BY_ID[v.id].name, () => sc(v.id), p.pesca[v.id] ? h('em', null, `×${p.pesca[v.id]}`) : null)),
        h('div', { class: 'tq-s' }, img(itemIcon(f.id), n ? 'pix' : 'pix buia'), h('h3', null, n ? o.name : '???'), n ? h('p', { class: 'tq-nota' }, `Il più pesante: ${fmtKg(p.recordPesci?.[f.id] ?? 0)}`) : null, h('p', { class: 'tq-lore' }, n ? o.desc : `Vive qui: ${FISH_DEF[f.id].where}`)), 'griglia');
    },
    segni() {
      const s = p.combo ?? [];
      foglio(L.corpo, 'Segni combinati', `${s.length} su ${COMBO.length}`, [
        h('p', { class: 'tq-nota' }, 'Fai un segno, poi subito un altro mentre il primo è ancora nell’aria.'),
        ...COMBO.map((c) => {
          const ok = s.includes(c.id), a = h('span'), b = h('span');
          if (ok) (a.innerHTML = iconaSegno(c.a)), (b.innerHTML = iconaSegno(c.b));
          return h('div', { class: `tq-voce${ok ? ' tq-combo' : ' ignota'}` }, ok ? a : null, ok ? h('b', null, '+') : null, ok ? b : null, h('div', null, h('b', null, ok ? c.name : '???'), h('p', null, ok ? c.desc : c.indizio)));
        }),
      ], null, 'voci');
    },
    borghi() {
      foglio(L.corpo, 'Che si dice di te', p.scelta ? (p.scelta === 'tieni' ? 'Il Gigante della valle' : 'La valle senza nebbia') : '', PAESI.map((id) => {
        const g = grado(p, id), f = Math.round(fama(p, id));
        return h('div', { class: 'tq-voce' }, h('b', null, `${REGIONS[id as keyof typeof REGIONS].name}: ${g.nome}`), h('p', null, `${g.nota} · ${f > 0 ? '+' : ''}${f}`));
      }), null, 'voci');
    },
    luoghi() {
      const s = p.sorprese ?? [], b = p.belvedere ?? [];
      foglio(L.corpo, 'Luoghi e stranezze', `${s.length + b.length} su ${Object.keys(STRANEZZE).length + BELVEDERI.length}`, [
        h('h4', null, 'Panchine'), ...BELVEDERI.map((v) => h('div', { class: `tq-voce${b.includes(v.id) ? '' : ' ignota'}` }, h('b', null, b.includes(v.id) ? v.name : 'Una panchina, da qualche parte'), b.includes(v.id) ? h('p', null, `«${v.pensa}»`) : null)),
        h('h4', null, 'Stranezze'), ...Object.entries(STRANEZZE).map(([id, v]) => h('div', { class: `tq-voce${s.includes(id) ? '' : ' ignota'}` }, h('b', null, s.includes(id) ? v.name : '???'), s.includes(id) ? h('p', null, v.desc) : null)),
      ], null, 'voci');
    },
    trofei() {
      const T = TROPHIES();
      foglio(L.corpo, 'Trofei', nota || `${p.trofei.length} su ${T.length}`, T.map((t) => {
        const [n, g] = t.check(p), preso = p.trofei.includes(t.id), ok = n >= g;
        return h('div', { class: `tq-trofeo${preso ? ' preso' : ok ? ' ok' : ''}` }, h('i', { 'aria-hidden': 'true' }, '★'), h('div', null, h('b', null, t.name), h('small', null, t.desc), h('div', { class: 'tq-barra' }, h('span', { style: { transform: `scaleX(${n / g})` } }))), preso ? h('em', null, 'Preso') : ok ? btn('Ritira', () => ((nota = k.premio(t.id)), play('trofeo'), disegna())) : h('em', null, `${n}/${g}`));
      }), null, 'trofei');
    },
  };
  function disegna() {
    for (const [id, b] of tasti) b.classList.toggle('on', id === pag);
    PAG[pag]();
  }
  disegna();
  play('carta');
}

export interface BancoHooks {
  giorno: number;
  pozioni(): number;
  comprato(v: Voce): void;
  venduto(v: Venduta): void;
  impugna(id: string): void;
  chiudi(): void;
}
/** Il banco di un mercante: due linguette, compra e vendi. */
export function bottega(ui: HTMLElement, p: Profile, chi: Persona, k: BancoHooks) {
  const banco = chi.banco!;
  let modo: 'compra' | 'vendi' = merce(p, chi, k.giorno, k.pozioni()).length ? 'compra' : 'vendi', scelta = '', nota = '';
  const L = libro(ui, BANCO_NOME[banco], k.chiudi);
  const tasti = (['compra', 'vendi'] as const).map((m) => {
    const b = h('button', { type: 'button', onclick: () => ((modo = m), (scelta = ''), (nota = ''), play('tap'), disegna()) }, m === 'compra' ? 'Compra' : 'Vendi');
    L.lati.append(b);
    return [m, b] as const;
  });
  L.lati.append(img(personaRitratto(chi.id), 'tq-oste'));
  const figura = (v: { tipo: string; id: string }) => (v.tipo === 'arma' ? armaRitratto(v.id) : itemIcon(v.tipo === 'pozione' ? 'pozione' : v.tipo === 'pasto' ? 'stufato' : v.id));
  function disegna() {
    for (const [m, b] of tasti) b.classList.toggle('on', m === modo);
    const testa = h('span', null, nota ? h('b', { class: 'tq-avviso' }, `${nota} · `) : null, soldi(p.coins));
    if (modo === 'compra') {
      const l = merce(p, chi, k.giorno, k.pozioni()), v = l.find((q) => q.id === scelta) ?? l.find((q) => !q.no && !q.mia) ?? l[0];
      const prendi = () => {
        const r = acquista(p, chi, v.id, k.giorno, k.pozioni());
        if ('no' in r) nota = r.no;
        else (nota = 'Affare fatto'), play('moneta'), k.comprato(r.ok), (scelta = v.id);
        disegna();
      };
      const az = v ? h('div', { class: 'tq-azioni' }, v.mia ? btn(p.heroes.barru.arma === v.id ? 'In mano' : 'Impugna', () => (k.impugna(v.id), play('equip'), disegna()), p.heroes.barru.arma === v.id) : btn(v.no ?? `Compra per ${v.price}`, prendi, !!v.no)) : null;
      foglio(L.corpo, BANCO_NOME[banco], testa, l.length ? l.map((q) => riga(q === v, () => ((scelta = q.id), (nota = ''), disegna()), img(figura(q), q.tipo === 'arma' ? 'arma' : 'pix'), h('span', null, h('b', { style: q.arma ? { color: COL_RAR[q.arma.rarity] } : undefined }, q.name), h('small', null, q.mia ? 'Già tua' : q.no && q.arma ? q.no : q.arma ? RARITY_LABEL[q.arma.rarity] : '')), soldi(q.price))) : [h('p', { class: 'tq-vuoto' }, 'Oggi compra soltanto.')],
        !v ? null : v.arma ? schedaArma(v.arma, az) : h('div', { class: 'tq-s' }, img(figura(v), 'pix'), h('h3', null, v.name), h('p', { class: 'tq-lore' }, v.desc), az));
    } else {
      const l = compra(p, chi), ch = (q: Venduta) => `${q.tipo}:${q.id}:${q.kg ?? ''}`, v = l.find((q) => ch(q) === scelta) ?? l[0];
      const dai = () => {
        const no = vendi(p, chi, v);
        if (no) nota = no;
        else (nota = `+${v.price}`), play('moneta'), k.venduto(v);
        disegna();
      };
      foglio(L.corpo, BANCO_NOME[banco], testa, l.length ? l.map((q) => riga(q === v, () => ((scelta = ch(q)), (nota = ''), disegna()), img(figura(q), q.tipo === 'arma' ? 'arma' : 'pix'), h('span', null, h('b', null, q.name), h('small', null, q.kg ? fmtKg(q.kg) : [q.nota, q.n > 1 ? `×${q.n}` : ''].filter(Boolean).join(' · '))), soldi(q.price))) : [h('p', { class: 'tq-vuoto' }, `${chi.name} non vede niente che possa servire.`)],
        v ? h('div', { class: 'tq-s' }, img(figura(v), v.tipo === 'arma' ? 'arma' : 'pix'), h('h3', null, v.name), h('p', { class: 'tq-lore' }, ITEM_BY_ID[v.id]?.desc ?? ARMA_BY_ID[v.id]?.lore ?? ''), h('div', { class: 'tq-azioni' }, btn(`Vendi per ${v.price}`, dai))) : null);
    }
  }
  disegna();
}
/** Quanto manca al prossimo livello, in parole. */
export const mancaAlLivello = (p: Profile) => (p.fame >= FAME_CAP ? 'Livello massimo' : `${xpToNext(p.fame) - p.xp} esperienza al prossimo`);
export { dimentica, prezzoOblio };
