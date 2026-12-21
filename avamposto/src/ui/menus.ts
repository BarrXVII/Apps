// Menu a schermo intero: cornice fissa, solo l'elenco interno scorre.

import type { Game } from '../game/game';
import { HOUR_SEC } from '../game/game';
import { WEAPONS, CONSUMABLES, RES, RES_INFO, RECIPES, AMMO_NAME, type Res, type Bag, type AmmoType } from '../game/items';
import { STAT_KEYS, STAT_INFO, PERKS, JOB_INFO, type Job, type Survivor, maxHpOf, xpToNext } from '../game/stats';
import { VILLAGE, MERCHANTS, SELL_PRICE, plotById } from '../game/village';
import { CHAPTERS } from '../game/story';
import { portraitURL } from '../art/characters';
import { img, icon, weaponIcon } from './icons';
import { esc } from './hud';
import { sfx, soundOn, setSound } from '../core/audio';
import { MAP_W, MAP_H } from '../world/map';
import { TILE } from '../world/defs';

export interface MenuHost {
  game: () => Game;
  toast: (t: string, ic?: string) => void;
  onClose: () => void;
  mapBase: () => ImageData;
  save: () => void;
  newGame: () => void;
  reduceShake: (v?: boolean) => boolean;
}

type Screen = { what: string; id?: string; tab?: string };

const LEVEL_NAMES = ['', 'Accampamento', 'Avamposto', 'Villaggio', 'Borgo fortificato', 'Città', 'Città Ribelle'];

export class Menus {
  el: HTMLElement;
  cur: Screen | null = null;
  private body!: HTMLElement;
  private scrollKeep = 0;

  constructor(root: HTMLElement, private h: MenuHost) {
    this.el = root;
    root.addEventListener('pointerdown', (e) => { if (e.target === root) { e.preventDefault(); } });
    root.addEventListener('pointerup', (e) => { if (e.target === root) this.close(); });
  }

  get open() { return !!this.cur; }

  show(what: string, id?: string, tab?: string) {
    const g = this.h.game();
    if (what === 'outpost') { what = 'bag'; tab = 'avamposto'; }
    if (what === 'survivors') { what = 'bag'; tab = 'sopravvissuti'; }
    if (what === 'bag' && !tab) tab = this.cur?.what === 'bag' ? this.cur.tab : 'zaino';
    const same = this.cur && this.cur.what === what && this.cur.id === id && this.cur.tab === tab;
    this.cur = { what, id, tab };
    g.paused = true;
    this.render(!!same);
    this.el.classList.remove('hidden');
  }

  close() {
    if (!this.cur) return;
    this.cur = null;
    this.el.classList.add('hidden');
    this.el.innerHTML = '';
    this.h.game().paused = false;
    sfx('ui');
    this.h.onClose();
  }

  refresh() { if (this.cur) this.render(true); }

  private frame(title: string, ic: string, tabs?: { id: string; label: string; ic: string; dot?: boolean }[]) {
    const t = this.cur!;
    this.el.innerHTML = `
      <div class="mframe ${t.what}">
        <div class="mhead">${img(ic, 'ico m')}<b>${esc(title)}</b><button class="mclose" aria-label="Chiudi">${img('close')}</button></div>
        ${tabs ? `<div class="mtabs">${tabs.map((x) => `<button class="mtab ${x.id === t.tab ? 'sel' : ''}" data-tab="${x.id}">${img(x.ic, 'ico s')}<span>${x.label}</span>${x.dot ? '<i class="dot"></i>' : ''}</button>`).join('')}</div>` : ''}
        <div class="mbody"></div>
      </div>`;
    this.body = this.el.querySelector('.mbody')!;
    this.el.querySelector('.mclose')!.addEventListener('pointerup', (e) => { e.preventDefault(); this.close(); });
    this.el.querySelectorAll<HTMLElement>('.mtab').forEach((b) => b.addEventListener('pointerup', (e) => { e.preventDefault(); sfx('ui'); this.show(t.what, t.id, b.dataset.tab); }));
  }

  private render(keepScroll: boolean) {
    const prev = this.el.querySelector('.mbody') as HTMLElement | null;
    this.scrollKeep = keepScroll && prev ? prev.scrollTop : 0;
    const t = this.cur!;
    switch (t.what) {
      case 'bag': this.bag(t.tab ?? 'zaino'); break;
      case 'plot': this.plot(t.id!); break;
      case 'shop': this.shop(t.id!); break;
      case 'craft': this.craft(t.id ?? 'banco'); break;
      case 'clinic': this.clinic(); break;
      case 'radio': this.radio(); break;
      case 'board': this.board(); break;
      case 'stash': this.stash(); break;
      case 'survivor': this.survivor(t.id!); break;
      case 'map': this.map(); break;
      case 'sleep': this.sleep(); break;
      case 'pause': this.pause(); break;
      default: this.close(); return;
    }
    this.body.scrollTop = this.scrollKeep;
  }

  /** Collega i pulsanti con data-act a una funzione. */
  private acts(fn: (act: string, el: HTMLElement) => string | null | void) {
    this.body.querySelectorAll<HTMLElement>('[data-act]').forEach((b) => b.addEventListener('pointerup', (e) => {
      e.preventDefault();
      if (b.classList.contains('off')) { const why = b.dataset.why; if (why) this.h.toast(why, 'warn'); sfx('empty', 0.5); return; }
      const err = fn(b.dataset.act!, b);
      if (typeof err === 'string') { this.h.toast(err, 'warn'); sfx('empty', 0.5); }
      else sfx('ui');
      if (this.cur) this.render(true);
    }));
  }

  // ======================= ZAINO E SCHEDE =======================
  private bag(tab: string) {
    const g = this.h.game();
    this.frame(g.pd.name, 'bag', [
      { id: 'zaino', label: 'Zaino', ic: 'bag' },
      { id: 'armi', label: 'Armi', ic: 'weapon' },
      { id: 'doti', label: 'Doti', ic: 'level', dot: g.pd.points > 0 },
      { id: 'sopravvissuti', label: 'Gente', ic: 'people' },
      { id: 'avamposto', label: 'Avamposto', ic: 'falo' },
      { id: 'diario', label: 'Diario', ic: 'quest' },
    ]);
    if (tab === 'zaino') this.tabPack();
    else if (tab === 'armi') this.tabWeapons();
    else if (tab === 'doti') this.tabStats();
    else if (tab === 'sopravvissuti') this.tabPeople();
    else if (tab === 'avamposto') this.tabOutpost();
    else this.tabJournal();
  }

  private tabPack() {
    const g = this.h.game(), pd = g.pd;
    const items = Object.entries(pd.items).filter(([, n]) => n > 0);
    const res = RES.filter((k) => (pd.pack[k] ?? 0) > 0);
    this.body.innerHTML = `
      <h4>Oggetti</h4>
      ${items.length ? `<div class="grid">${items.map(([id, n]) => {
        const c = CONSUMABLES[id];
        return `<div class="card">${img(id, 'ico l')}<div><b>${c.name} ×${n}</b><small>${c.desc}</small></div><button class="btn" data-act="use:${id}">${c.throwable ? 'Lancia' : 'Usa'}</button></div>`;
      }).join('')}</div>` : '<p class="muted">Nessun oggetto. Fruga nei contenitori, crea al banco o compra dai mercanti.</p>'}
      <h4>Munizioni</h4>
      <div class="chips">${(Object.keys(AMMO_NAME) as AmmoType[]).map((k) => `<span class="chip">${img('ammo_' + k, 'ico s')}${AMMO_NAME[k]}: <b>${pd.ammo[k]}</b></span>`).join('')}</div>
      <h4>Materiali nello zaino <small class="muted">(depositali nel Magazzino o in una Cassa)</small></h4>
      ${res.length ? `<div class="chips">${res.map((k) => `<span class="chip">${img(k, 'ico s')}${RES_INFO[k].name}: <b>${pd.pack[k]}</b></span>`).join('')}</div>` : '<p class="muted">Zaino vuoto.</p>'}
      <h4>Chiavi e documenti</h4>
      ${pd.keys.length ? `<div class="chips">${pd.keys.map((k) => `<span class="chip">${img('key', 'ico s')}${keyName(k)}</span>`).join('')}</div>` : '<p class="muted">Nessuno.</p>'}
    `;
    this.acts((a) => {
      const id = a.split(':')[1];
      const c = CONSUMABLES[id];
      if (c.throwable) { this.close(); g.useItem(id); return; }
      g.useItem(id);
    });
  }

  private tabWeapons() {
    const g = this.h.game(), pd = g.pd;
    const slotName = ['Corpo a corpo', 'Pistola', 'Arma lunga'];
    this.body.innerHTML = `
      <div class="slots">${[0, 1, 2].map((s) => {
        const w = pd.slots[s] ? WEAPONS[pd.slots[s]] : null;
        return `<div class="slot ${pd.slot === s ? 'sel' : ''}"><small>${s + 1} · ${slotName[s]}</small>${w ? `<img class="ico w" src="${weaponIcon(w.art)}" alt=""><b>${w.name}</b>` : '<em class="muted">vuoto</em>'}</div>`;
      }).join('')}</div>
      <h4>Arsenale</h4>
      <div class="grid">${pd.weapons.map((id) => {
        const w = WEAPONS[id];
        const eq = pd.slots[w.slot] === id;
        const dps = w.melee ? w.dmg / w.rate : (w.dmg * (w.pellets ?? 1)) / w.rate;
        return `<div class="card ${eq ? 'eq' : ''}"><img class="ico w" src="${weaponIcon(w.art)}" alt=""><div><b>${w.name}</b><small>${slotName[w.slot]} · Danno ${w.dmg}${w.pellets ? '×' + w.pellets : ''} · DPS ${Math.round(dps)}${w.ammo ? ` · ${AMMO_NAME[w.ammo]} · Car. ${pd.mags[id] ?? 0}/${w.mag}` : ''}</small></div><button class="btn ${eq ? 'off' : ''}" data-act="eq:${id}">${eq ? 'In uso' : 'Equipaggia'}</button></div>`;
      }).join('')}</div>`;
    this.acts((a) => {
      const id = a.split(':')[1];
      const w = WEAPONS[id];
      pd.slots[w.slot] = id;
      pd.slot = w.slot;
      g.player.reloadT = 0;
      sfx('reload', 0.5);
    });
  }

  private tabStats() {
    const g = this.h.game(), pd = g.pd;
    this.body.innerHTML = `
      <div class="lvline"><b>Livello ${pd.level}</b><span class="bar xp"><i style="width:${(pd.xp / xpToNext(pd.level)) * 100}%"></i></span><small>${pd.xp}/${xpToNext(pd.level)} PE</small></div>
      ${pd.points ? `<p class="hl">${img('level', 'ico s')} Hai ${pd.points} punt${pd.points > 1 ? 'i' : 'o'} dote da assegnare!</p>` : '<p class="muted">Ogni livello ti dà un punto dote da spendere qui.</p>'}
      <div class="stats">${STAT_KEYS.map((k) => statRow(k, pd.stats[k], pd.points > 0 && pd.stats[k] < 10 ? `<button class="btn sm" data-act="up:${k}">+</button>` : '')).join('')}</div>
      <p class="muted">PV massimi: ${g.player.maxHp} · Velocità ${Math.round(100 + pd.stats.AGI * 4)}% · Compagni al seguito: ${g.squadMax()}</p>`;
    this.acts((a) => {
      const k = a.split(':')[1] as (typeof STAT_KEYS)[number];
      if (pd.points <= 0 || pd.stats[k] >= 10) return 'Massimo raggiunto';
      pd.stats[k]++;
      pd.points--;
      const old = g.player.maxHp;
      g.player.maxHp = g.playerMaxHp();
      g.player.hp += g.player.maxHp - old;
      g.fx('levelup', g.player.x, g.player.y, g.player.level);
      sfx('level');
      return null;
    });
  }

  private tabPeople() {
    const g = this.h.game();
    const live = g.op.survivors.filter((s) => !s.exiled);
    const squad = live.filter((s) => s.squad).length;
    this.body.innerHTML = `
      <p class="muted">${live.length} sopravvissuti · Posti letto ${g.housing()} · Squadra ${squad}/${g.squadMax()}</p>
      ${live.length ? `<div class="grid">${live.map((s) => `
        <div class="card person" data-act="open:${s.id}">
          <img class="pt" src="${portraitURL(s.look)}" alt="">
          <div><b>${esc(s.name)} <small>Liv ${s.level}</small></b><small>${JOB_INFO[s.job].name} · ${PERKS[s.perk].name}${s.injured ? ` · <span class="bad">Ferito (${s.injured}g)</span>` : ''}${s.squad ? ' · <span class="good">In squadra</span>' : ''}</small>
          <span class="mini-stats">${STAT_KEYS.map((k) => `<i title="${STAT_INFO[k].name}" style="--c:${STAT_INFO[k].col}">${k}<b>${s.stats[k]}</b></i>`).join('')}</span></div>
        </div>`).join('')}</div>` : '<p class="muted">Sei ancora solo. Salva chi chiede aiuto via radio e segui la storia per reclutare.</p>'}`;
    this.acts((a) => { this.show('survivor', a.split(':')[1]); });
  }

  private tabOutpost() {
    const g = this.h.game(), op = g.op;
    const next = op.level < 6 ? g.levelReq(op.level + 1) : [];
    const built = Object.entries(op.built);
    this.body.innerHTML = `
      <div class="ophead"><b>${LEVEL_NAMES[op.level]}</b><small>Livello ${op.level} · Morale ${op.morale}% · Falò ${op.lit ? Math.ceil(op.faloHp) + ' PV' : 'spento'} · Posti letto ${g.housing()}</small></div>
      ${next.length ? `<h4>Per salire al livello ${op.level + 1}: ${LEVEL_NAMES[op.level + 1]}</h4><ul class="req">${next.map((r) => `<li class="${r.ok ? 'ok' : ''}">${r.ok ? '✔' : '○'} ${r.text}</li>`).join('')}</ul>` : '<p class="hl">Livello massimo: questa è una vera città ribelle.</p>'}
      <h4>Magazzino</h4>
      <div class="chips">${RES.map((k) => `<span class="chip">${img(k, 'ico s')}${RES_INFO[k].name}: <b>${op.stock[k] ?? 0}</b></span>`).join('')}</div>
      <h4>Edifici del villaggio</h4>
      ${built.length || op.building.length ? `<div class="chips">${built.map(([, k]) => `<span class="chip">${img('build', 'ico s')}${VILLAGE[k].name}</span>`).join('')}${op.building.map((c) => `<span class="chip warn">${img('build', 'ico s')}${VILLAGE[c.kind].name} ${Math.floor((c.t / c.dur) * 100)}%</span>`).join('')}</div>` : '<p class="muted">Nessuno. Avvicinati ai cartelli dei lotti attorno al Falò per costruire case, negozi e altro.</p>'}
      <p class="muted">Produzione: assegna un lavoro ai sopravvissuti. Consumano 1 cibo e 1 acqua al giorno.</p>`;
  }

  private tabJournal() {
    const g = this.h.game();
    const st = g.currentStep();
    this.body.innerHTML = `
      <h4>Capitolo ${st?.chapter ?? 8}: ${CHAPTERS[st?.chapter ?? 8]}</h4>
      <p class="hl">${st ? esc(st.goal + g.stepProgress()) : 'La storia è conclusa. La città continua.'}</p>
      ${st?.hint ? `<p class="muted">${esc(st.hint)}</p>` : ''}
      <h4>Comandi</h4>
      <ul class="keys">
        <li><b>Muovi</b> WASD / joystick a sinistra</li><li><b>Mira e spara</b> mouse + clic / pulsante rosso (mira automatica)</li>
        <li><b>Usa</b> E / pulsante mano (tieni premuto)</li><li><b>Ricarica</b> R · <b>Cambia arma</b> Q o 1-2-3 · <b>Lancia</b> G</li>
        <li><b>Costruisci</b> B · <b>Zaino</b> Tab o I · <b>Mappa</b> M · <b>Pausa</b> Esc</li>
      </ul>
      <h4>Consigli</h4>
      <ul class="keys">
        <li>Le incursioni arrivano alle 22: alza muri attorno al Falò e piazza sacchi di sabbia.</li>
        <li>Entra negli edifici: il tetto diventa trasparente. Usa le scale per i piani superiori.</li>
        <li>Ogni sopravvissuto ha 7 doti diverse: il lavoro giusto rende di più.</li>
      </ul>`;
  }

  // ======================= SCHEDA SOPRAVVISSUTO =======================
  private survivor(id: string) {
    const g = this.h.game();
    const s = g.op.survivors.find((x) => x.id === id);
    if (!s) { this.close(); return; }
    this.frame(s.name, 'people');
    const jobs = (Object.keys(JOB_INFO) as Job[]).map((j) => {
      const info = JOB_INFO[j];
      const ok = !info.needs || g.hasVillage(info.needs);
      return `<button class="job ${s.job === j ? 'sel' : ''} ${ok ? '' : 'off'}" data-act="job:${j}" data-why="Serve: ${info.needs ? VILLAGE[info.needs]?.name : ''}"><b>${info.name}</b><small>${info.stats.length ? info.stats.map((k) => k).join('+') : '—'}</small></button>`;
    }).join('');
    const wsel = g.pd.weapons.filter((w) => w !== 'fists').map((w) => `<button class="wbtn ${s.weapon === w ? 'sel' : ''}" data-act="w:${w}"><img class="ico w" src="${weaponIcon(WEAPONS[w].art)}" alt=""><small>${WEAPONS[w].name}</small></button>`).join('');
    const mhp = maxHpOf(s.stats, s.perk, s.level);
    this.body.innerHTML = `
      <div class="sv-top">
        <img class="pt big" src="${portraitURL(s.look)}" alt="">
        <div><b>${esc(s.name)}</b><small>Livello ${s.level} · PV ${Math.ceil(Math.min(s.hp, mhp))}/${mhp}${s.injured ? ` · <span class="bad">Ferito: ${s.injured} giorni</span>` : ''}</small>
        <p class="bio">${esc(s.bio)}</p>
        <p class="perk">${img('level', 'ico s')}<b>${PERKS[s.perk].name}</b>: ${PERKS[s.perk].desc}</p></div>
      </div>
      <div class="stats">${STAT_KEYS.map((k) => statRow(k, s.stats[k], '')).join('')}</div>
      <h4>Lavoro <small class="muted">${esc(JOB_INFO[s.job].desc)}</small></h4>
      <div class="jobs">${jobs}</div>
      <h4>Squadra</h4>
      <button class="btn wide ${s.injured ? 'off' : ''}" data-act="squad" data-why="È ferito">${s.squad ? 'Lascia all\'avamposto' : 'Porta con te in esplorazione'}</button>
      <h4>Arma</h4>
      <div class="wsel">${wsel || '<p class="muted">Trova o costruisci armi per armare i tuoi.</p>'}</div>`;
    this.acts((a) => {
      const [k, v] = a.split(':');
      if (k === 'job') { s.job = v as Job; if (s.squad) g.setSquad(s, false); return null; }
      if (k === 'squad') return g.setSquad(s, !s.squad);
      if (k === 'w') { s.weapon = v; g.syncSurvivorActors(); return null; }
      return null;
    });
  }

  // ======================= LOTTO DEL VILLAGGIO =======================
  private plot(id: string) {
    const g = this.h.game();
    const plot = plotById(id);
    const c = g.op.building.find((b) => b.plot === id);
    this.frame(c ? 'Cantiere' : 'Lotto edificabile', 'build');
    if (c) {
      const pct = Math.floor((c.t / c.dur) * 100);
      const workers = g.op.survivors.filter((s) => !s.squad && !s.injured && !s.exiled).length;
      this.body.innerHTML = `<h4>${VILLAGE[c.kind].name}</h4><div class="bar big"><i style="width:${pct}%"></i><span>${pct}%</span></div>
        <p class="muted">${workers} sopravvissut${workers === 1 ? 'o lavora' : 'i lavorano'} al cantiere. Più gente resta all'avamposto, più si va veloci.</p>`;
      return;
    }
    const av = g.available();
    const wf = g.woodFactor();
    this.body.innerHTML = `<p class="muted">Gli edifici del villaggio arrivano già fatti: paghi i materiali, i tuoi li tirano su.</p>
      <div class="grid">${plot.kinds.map((k) => {
        const d = VILLAGE[k];
        const cost: Bag = { ...d.cost };
        if (cost.legno) cost.legno = Math.ceil(cost.legno * wf);
        const lock = g.op.level < d.level ? `Serve avamposto livello ${d.level}` : d.story && g.curChapter() < d.story ? 'Si sblocca con la storia' : '';
        const can = !lock && costOk(av, cost);
        return `<div class="card bld ${lock ? 'locked' : ''}">${img(villageIcon(k), 'ico l')}<div><b>${d.name}</b><small>${d.desc}${d.housing ? ` (+${d.housing} letti)` : ''}</small>${costHtml(cost, av)}${lock ? `<em class="bad">${lock}</em>` : ''}</div>
          <button class="btn ${can ? '' : 'off'}" data-act="b:${k}" data-why="${lock || 'Risorse insufficienti'}">Costruisci</button></div>`;
      }).join('')}</div>`;
    this.acts((a) => {
      const err = g.startVillage(id, a.split(':')[1]);
      if (!err) { this.close(); }
      return err;
    });
  }

  // ======================= NEGOZIO =======================
  private shop(id: string) {
    const g = this.h.game();
    const m = MERCHANTS[id];
    this.frame(m.name, 'shop', [{ id: 'compra', label: 'Compra', ic: 'shop' }, { id: 'vendi', label: 'Vendi', ic: 'bossoli' }]);
    const tab = this.cur!.tab ?? 'compra';
    if (!this.cur!.tab) this.cur!.tab = 'compra';
    this.el.querySelectorAll('.mtab').forEach((b) => b.classList.toggle('sel', (b as HTMLElement).dataset.tab === tab));
    const bos = g.available().bossoli ?? 0;
    const head = `<div class="merchant"><img class="pt" src="${portraitURL(m.look)}" alt=""><p>“${esc(m.greet)}”</p><span class="chip">${img('bossoli', 'ico s')}<b>${bos}</b> bossoli</span></div>`;
    if (tab === 'compra') {
      this.body.innerHTML = head + `<div class="grid">${m.sells.map((it, i) => {
        const price = Math.round(it.price * g.priceMul());
        const owned = it.kind === 'weapon' && g.pd.weapons.includes(it.id);
        const name = it.kind === 'weapon' ? WEAPONS[it.id].name : it.kind === 'item' ? CONSUMABLES[it.id].name : it.kind === 'ammo' ? AMMO_NAME[it.id as AmmoType] : RES_INFO[it.id as Res].name;
        const ic = it.kind === 'weapon' ? `<img class="ico w" src="${weaponIcon(WEAPONS[it.id].art)}" alt="">` : img(it.kind === 'ammo' ? 'ammo_' + it.id : it.id, 'ico l');
        return `<div class="card">${ic}<div><b>${name}${it.n > 1 ? ' ×' + it.n : ''}</b><small>${it.kind === 'weapon' ? `Danno ${WEAPONS[it.id].dmg}${WEAPONS[it.id].pellets ? '×' + WEAPONS[it.id].pellets : ''}` : it.kind === 'item' ? CONSUMABLES[it.id].desc : it.kind === 'ammo' ? 'Nello zaino' : 'Va nel magazzino'}</small></div>
          <button class="btn ${owned || bos < price ? 'off' : ''}" data-act="buy:${i}" data-why="${owned ? 'Ce l\'hai già' : 'Non hai abbastanza bossoli'}">${img('bossoli', 'ico s')}${price}</button></div>`;
      }).join('')}</div>`;
      this.acts((a) => g.buy(id, +a.split(':')[1]));
    } else {
      const av = g.available();
      const list = m.buys.filter((k) => k !== 'weapon') as Res[];
      const mul = 1.6 - g.priceMul() * 0.5;
      this.body.innerHTML = head + (list.length ? `<div class="grid">${list.map((k) => {
        const have = av[k] ?? 0;
        const n = k === 'componenti' || k === 'medicine' ? 1 : 5;
        const got = Math.round(SELL_PRICE[k] * n * mul);
        return `<div class="card">${img(k, 'ico l')}<div><b>${RES_INFO[k].name} ×${n}</b><small>Ne hai ${have}</small></div><button class="btn ${have < n ? 'off' : ''}" data-act="sell:${k}:${n}" data-why="Non ne hai abbastanza">+${got}</button></div>`;
      }).join('')}</div>` : '<p class="muted">Gina non compra materiali: solo bossoli sonanti.</p>');
      this.acts((a) => { const [, k, n] = a.split(':'); return g.sell(k as Res, +n, SELL_PRICE[k]); });
    }
  }

  // ======================= BANCO / OFFICINA / LABORATORIO =======================
  private craft(station: string) {
    const g = this.h.game();
    const title = { banco: 'Banco da lavoro', officina: 'Officina', laboratorio: 'Laboratorio', infermeria: 'Infermeria' }[station] ?? 'Banco';
    this.frame(title, 'gear');
    const list = RECIPES.filter((r) => r.station === station || (station === 'officina' && r.station === 'banco'));
    const av = g.available();
    this.body.innerHTML = `<p class="muted">Usa i materiali del magazzino e dello zaino.</p><div class="grid">${list.map((r) => {
      const owned = (r.out.weapon && g.pd.weapons.includes(r.out.weapon)) || (r.out.key && g.pd.keys.includes(r.out.key));
      const ic = r.out.weapon ? `<img class="ico w" src="${weaponIcon(WEAPONS[r.out.weapon].art)}" alt="">` : img(r.out.item ?? (r.out.ammo ? 'ammo_' + r.out.ammo : 'radio'), 'ico l');
      const can = !owned && costOk(av, r.cost);
      return `<div class="card">${ic}<div><b>${r.name}</b>${costHtml(r.cost, av)}</div><button class="btn ${can ? '' : 'off'}" data-act="c:${r.id}" data-why="${owned ? 'Ce l\'hai già' : 'Risorse insufficienti'}">${owned ? 'Fatto' : 'Crea'}</button></div>`;
    }).join('')}</div>`;
    this.acts((a) => {
      const err = g.craft(a.split(':')[1]);
      if (!err) g.fx('construct', g.player.x, g.player.y - 8, g.player.level);
      return err;
    });
  }

  private clinic() {
    const g = this.h.game();
    this.frame('Infermeria', 'medikit');
    const inj = g.op.survivors.filter((s) => s.injured > 0 && !s.exiled);
    const av = g.available();
    this.body.innerHTML = `
      <div class="card"><img class="pt" src="${portraitURL(g.pd.look)}" alt=""><div><b>Fatti curare</b><small>PV ${Math.ceil(g.player.hp)}/${g.player.maxHp} · costa 2 medicine</small></div><button class="btn ${g.player.hp >= g.player.maxHp || (av.medicine ?? 0) < 2 ? 'off' : ''}" data-act="heal" data-why="${g.player.hp >= g.player.maxHp ? 'Stai bene' : 'Servono 2 medicine'}">Cura</button></div>
      <h4>Feriti</h4>
      ${inj.length ? `<div class="grid">${inj.map((s) => `<div class="card"><img class="pt" src="${portraitURL(s.look)}" alt=""><div><b>${esc(s.name)}</b><small>${s.injured} giorni di convalescenza</small></div><button class="btn ${(av.medicine ?? 0) < 1 ? 'off' : ''}" data-act="cure:${s.id}" data-why="Serve 1 medicina">${img('medicine', 'ico s')}1</button></div>`).join('')}</div>` : '<p class="muted">Nessun ferito.</p>'}
      <h4>Preparati</h4>
      <div class="grid">${RECIPES.filter((r) => r.station === 'infermeria').map((r) => `<div class="card">${img(r.out.item!, 'ico l')}<div><b>${r.name}</b>${costHtml(r.cost, av)}</div><button class="btn ${costOk(av, r.cost) ? '' : 'off'}" data-act="c:${r.id}" data-why="Risorse insufficienti">Crea</button></div>`).join('')}</div>`;
    this.acts((a) => {
      if (a === 'heal') return g.heal();
      const [k, v] = a.split(':');
      if (k === 'c') return g.craft(v);
      const s = g.op.survivors.find((x) => x.id === v);
      if (!s) return null;
      if (!g.pay({ medicine: 1 })) return 'Serve 1 medicina';
      s.injured = Math.max(0, s.injured - 1);
      if (!s.injured) { s.hp = maxHpOf(s.stats, s.perk, s.level); g.syncSurvivorActors(); }
      return null;
    });
  }

  private radio() {
    const g = this.h.game();
    this.frame('Torre Radio', 'radio');
    const sos = g.op.sos.filter((s) => !s.done);
    const raid = g.op.raid;
    this.body.innerHTML = `
      <h4>Richieste d'aiuto</h4>
      ${sos.length ? `<ul class="req">${sos.map((s) => `<li>${img('warn', 'ico s')} Qualcuno è in trappola a <b>${s.zone}</b> (${dir(g, s.x, s.y)})</li>`).join('')}</ul><p class="muted">Sulla mappa sono i puntini bianchi lampeggianti. Salvali e unisciti a te.</p>` : '<p class="muted">Solo fruscio. Riprova domani.</p>'}
      <h4>Pericoli</h4>
      <p>${raid ? (raid.active ? 'Un\'incursione è in corso!' : `Movimenti sospetti: attacco previsto alle 22:00 (${raid.size} nemici)`) : 'Nessun movimento ostile intercettato.'}</p>
      <p class="muted">Minaccia: ${Math.round(g.op.threat)} · Più l'avamposto cresce, più attira attenzioni.</p>`;
  }

  private board() {
    const g = this.h.game();
    this.frame('Bacheca dei contratti', 'quest');
    this.body.innerHTML = `<p class="muted">I contratti si rinnovano ogni due giorni. Ricompensa nel magazzino.</p>
      ${g.op.contracts.length ? `<div class="grid">${g.op.contracts.map((c, i) => {
        const done = c.kind === 'kill' ? c.got >= c.n : (g.available()[c.target as Res] ?? 0) >= c.n;
        return `<div class="card">${img(c.kind === 'kill' ? 'skull' : c.target, 'ico l')}<div><b>${esc(c.text)}</b><small>${c.kind === 'kill' ? `Progresso ${Math.min(c.got, c.n)}/${c.n}` : `Ne hai ${g.available()[c.target as Res] ?? 0}`} · Premio: ${Object.entries(c.reward).map(([k, v]) => `${v} ${k}`).join(', ')}</small></div>
          <button class="btn ${done ? '' : 'off'}" data-act="claim:${i}" data-why="Non ancora completato">Riscuoti</button></div>`;
      }).join('')}</div>` : '<p class="muted">Nessun contratto. Torna domani.</p>'}`;
    this.acts((a) => g.claimContract(+a.split(':')[1]));
  }

  private stash() {
    const g = this.h.game(), op = g.op;
    this.frame('Magazzino', 'stash');
    this.body.innerHTML = `
      <div class="chips">${RES.map((k) => `<span class="chip">${img(k, 'ico s')}${RES_INFO[k].name}: <b>${op.stock[k] ?? 0}</b></span>`).join('')}</div>
      <h4>Munizioni per le torrette</h4>
      <p class="muted">Le torrette sparano 9mm presi da qui. Nel deposito: <b>${op.ammo.leggere}</b>. Nello zaino: <b>${g.pd.ammo.leggere}</b>.</p>
      <div class="row"><button class="btn ${g.pd.ammo.leggere < 10 ? 'off' : ''}" data-act="dep" data-why="Ti servono almeno 10 colpi">Deposita 10</button><button class="btn ${op.ammo.leggere < 10 ? 'off' : ''}" data-act="take" data-why="Il deposito è vuoto">Preleva 10</button></div>`;
    this.acts((a) => {
      if (a === 'dep') { g.pd.ammo.leggere -= 10; op.ammo.leggere += 10; }
      else { op.ammo.leggere -= 10; g.pd.ammo.leggere += 10; }
      return null;
    });
  }

  // ======================= MAPPA =======================
  private map() {
    const g = this.h.game();
    this.frame('Mappa', 'map');
    this.body.classList.add('mapbody');
    this.body.innerHTML = `<canvas class="bigmap" width="${MAP_W}" height="${MAP_H}"></canvas><div class="legend">
      <span><i style="background:#fff"></i>Tu</span><span><i style="background:#ffcf5a"></i>Obiettivo</span><span><i style="background:#ff9a2a"></i>Falò</span><span><i style="background:#e8e8e8;border-radius:50%"></i>SOS</span></div>`;
    const c = this.body.querySelector('canvas')!;
    const x = c.getContext('2d')!;
    const base = this.h.mapBase();
    const out = x.createImageData(MAP_W, MAP_H);
    for (let i = 0; i < MAP_W * MAP_H; i++) {
      const ex = g.explored[i] ? 1 : 0.22;
      out.data[i * 4] = base.data[i * 4] * ex; out.data[i * 4 + 1] = base.data[i * 4 + 1] * ex; out.data[i * 4 + 2] = base.data[i * 4 + 2] * (ex === 1 ? 1 : 0.3); out.data[i * 4 + 3] = 255;
    }
    x.putImageData(out, 0, 0);
    x.font = '6px "Pixelify Sans", monospace';
    x.textAlign = 'center';
    for (const z of g.map.zones) {
      if (z.kind === 'strada') continue;
      const cx = z.x + z.w / 2, cy = z.y + z.h / 2;
      if (!g.explored[Math.floor(cy) * MAP_W + Math.floor(cx)] && z.danger > 0) continue;
      x.fillStyle = 'rgba(0,0,0,.6)'; x.fillText(z.name, cx + 0.5, cy + 0.5);
      x.fillStyle = '#f2e6c8'; x.fillText(z.name, cx, cy);
    }
    for (const s of g.op.sos) if (!s.done) { x.fillStyle = '#e8e8e8'; x.beginPath(); x.arc(s.x, s.y, 2, 0, 7); x.fill(); }
    const mk = g.marker();
    if (mk) { x.strokeStyle = '#ffcf5a'; x.lineWidth = 1; x.beginPath(); x.arc(mk.x / TILE, mk.y / TILE, 3, 0, 7); x.stroke(); }
    x.fillStyle = '#fff';
    x.fillRect(Math.floor(g.player.x / TILE) - 1, Math.floor(g.player.y / TILE) - 1, 3, 3);
  }

  // ======================= DORMIRE / PAUSA =======================
  private sleep() {
    const g = this.h.game();
    this.frame('Riposare', 'sleep');
    const raid = g.op.raid && !g.op.raid.active && g.hour < 22;
    this.body.innerHTML = `<p>${raid ? 'Dormi fino a poco prima dell\'incursione delle 22:00. Preparati.' : 'Dormi fino al mattino. Recuperi tutti i PV, ma avrai fame e sete.'}</p>
      <div class="row"><button class="btn wide" data-act="ok">${img('sleep', 'ico s')} Dormi</button></div>`;
    this.acts(() => { g.passNight(); this.close(); g.toast(raid ? 'Ti svegli: stanno arrivando!' : 'Un nuovo giorno all\'Avamposto', raid ? 'warn' : 'sun'); });
  }

  private pause() {
    const g = this.h.game();
    this.frame('Pausa', 'pause');
    const hrs = Math.floor((g.day - 1) * 24 + g.hour);
    this.body.innerHTML = `
      <p class="muted">Giorno ${g.day} · ${hrs} ore sopravvissute · un giorno dura ${Math.round(HOUR_SEC * 24 / 60)} minuti</p>
      <div class="opts">
        <button class="btn wide" data-act="sound">${img(soundOn() ? 'radio' : 'close', 'ico s')} Suono: ${soundOn() ? 'acceso' : 'spento'}</button>
        <button class="btn wide" data-act="shake">${img('gear', 'ico s')} Scossoni dello schermo: ${this.h.reduceShake() ? 'ridotti' : 'pieni'}</button>
        <button class="btn wide" data-act="save">${img('stash', 'ico s')} Salva ora</button>
        <button class="btn wide danger" data-act="new">${img('warn', 'ico s')} Nuova partita</button>
      </div>
      <p class="muted">Il gioco si salva da solo ogni minuto e quando chiudi la pagina.</p>`;
    this.acts((a) => {
      if (a === 'sound') setSound(!soundOn());
      if (a === 'shake') this.h.reduceShake(!this.h.reduceShake());
      if (a === 'save') { this.h.save(); this.h.toast('Partita salvata', 'stash'); }
      if (a === 'new') {
        const b = this.body.querySelector('[data-act="new"]') as HTMLElement;
        if (b.dataset.confirm) { this.close(); this.h.newGame(); return null; }
        setTimeout(() => { const nb = this.body?.querySelector('[data-act="new"]') as HTMLElement | null; if (nb) { nb.dataset.confirm = '1'; nb.innerHTML = `${img('warn', 'ico s')} Sicuro? Tocca ancora per cancellare tutto`; } }, 0);
      }
      return null;
    });
  }
}

// ---------------- utilità ----------------
export function statRow(k: (typeof STAT_KEYS)[number], v: number, extra: string) {
  const info = STAT_INFO[k];
  return `<div class="stat"><span class="sk" style="--c:${info.col}">${k}</span><div class="sinfo"><b>${info.name}</b><small>${info.desc}</small></div>
    <span class="pips">${Array.from({ length: 10 }, (_, i) => `<i class="${i < v ? 'on' : ''}" style="--c:${info.col}"></i>`).join('')}</span><b class="sv">${v}</b>${extra}</div>`;
}

function costOk(av: Bag, cost: Bag) { return (Object.keys(cost) as Res[]).every((k) => (av[k] ?? 0) >= (cost[k] ?? 0)); }
function costHtml(cost: Bag, av: Bag) {
  return `<span class="cost">${(Object.keys(cost) as Res[]).map((k) => `<span class="${(av[k] ?? 0) >= (cost[k] ?? 0) ? '' : 'no'}">${img(k, 'ico s')}${cost[k]}</span>`).join('')}</span>`;
}
function villageIcon(k: string) { return ({ casa: 'sleep', magazzino: 'stash', orto: 'cibo', pozzo: 'acqua', infermeria: 'medikit', radio: 'radio', officina: 'gear', caserma: 'weapon', armeria: 'weapon', emporio: 'shop', rigattiere: 'rottami', laboratorio: 'quest' } as Record<string, string>)[k] ?? 'build'; }
function keyName(k: string) { return ({ cassa: 'Cassa di Aurora', tessera: 'Tessera magnetica', disturbatore: 'Disturbatore di frequenza', documenti: 'Documenti ECO' } as Record<string, string>)[k] ?? k; }
function dir(g: Game, x: number, y: number) {
  const dx = x - g.player.x / TILE, dy = y - g.player.y / TILE;
  const d = Math.round(Math.hypot(dx, dy));
  const a = Math.atan2(dy, dx);
  const names = ['est', 'sud-est', 'sud', 'sud-ovest', 'ovest', 'nord-ovest', 'nord', 'nord-est'];
  return `${names[((Math.round(a / (Math.PI / 4)) % 8) + 8) % 8]}, ${d * 2} m`;
}
export function surv(s: Survivor) { return s; }
export { icon };
