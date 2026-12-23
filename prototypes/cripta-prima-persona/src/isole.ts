// Il mare, lato gioco: salire e scendere dalla barca, approdi, scoperta delle isole, il mistero del
// faro, conche e santuario, casse alla deriva, pesca al largo, Nonna Marea e il traghetto di Nerina
// (che riporta sempre al pontile: nessuno resta bloccato). Le regole stanno in game/barca.ts,
// game/isole.ts e game/mare.ts; la grafica in render/mare.ts, render/barca.ts, render/isole.ts.
// main.ts lo chiama con pochi agganci, come forgia.ts e mondo.ts. In due ognuno ha la sua barca, le
// sue scoperte e i suoi premi: qui si guarda sempre il profilo di chi gioca su questo telefono.
import { luogo } from './prima/copione';
import { scena } from './prima/scena';
import type { GameEvent, Unit, World } from './game/combat';
import type { OverworldData } from './game/overworld';
import type { Profile } from './game/save';
import { CHIGLIA, IMBARCO, approdo, barcaDi, type Ormeggio } from './game/barca';
import { BANCO, MOLO_Y, RIVA_X, isolaAt, largo, rivaAt, type Isola, type Mare } from './game/mare';
import {
  BARCA_MAT,
  BARCA_MONETE,
  CONCA_NOME,
  CONCHE,
  ISOLA_RIGA,
  TARTA_R,
  TESTI,
  bancoAt,
  banchiPronti,
  barcaBlocco,
  cassaPresa,
  casse,
  donoTarta,
  fatto,
  mareDi,
  nota,
  pescaBanco,
  postoAt,
  premio,
  riparaBarca,
  ripesca,
  scopri,
  segna,
  suona,
  tartaruga,
  type Premio,
} from './game/isole';
import { addMats, MAT_BY_ID } from './game/materials';
import { ITEM_BY_ID } from './game/items';
import { NPCS } from './game/quests';
import type { GameView } from './render/view';
import { playMare } from './audio';
import { dialogueBox } from './ui/rpg';
import { paginaMare, veloTraghetto, type Pagina } from './ui/isole';

export interface IsoleHost {
  map: OverworldData;
  profile: Profile;
  view: GameView;
  ui: HTMLElement;
  world(): World | null;
  busy(): boolean;
  setModal(on: boolean): void;
  guest(): boolean;
  /** il nome dell'amico, se si gioca in due */
  peer(): string | null;
  giorno(): number;
  save(): void;
  toast(text: string, secs?: number, color?: string): void;
  flash(text: string, cls?: string): void;
  intro(title: string, sub: string): void;
  freezeInput(): void;
  addCoins(n: number): void;
  addItem(id: string, n: number): number;
  grantWeapon(id: string): void;
  grantGear(id: string): void;
  /** pesca: con un pesce già scelto, oppure quello della regione */
  fish(id?: string): void;
  /** sposta la squadra di questo giocatore in un punto (in due lo chiede a chi ospita) */
  teleport(x: number, z: number): void;
  /** consuma gli eventi del mondo (effetti e suoni) anche a gioco fermo */
  eventi(): void;
  /** la carta è cambiata (un'isola in più): si ridisegna */
  carta(): void;
}

type Act = { label: string; name: string; kind: string };

export class Isole {
  private m: Mare;
  private acceso = false;
  private isola: string | null = null;
  private visto: Isola | null = null;
  private seq: string[] = [];
  private t = 0;
  private giornoCasse = -1;
  private remo = 0;
  private ondaT = 0;
  private varo = -1;
  private coda: { t: number; fn: () => void }[] = [];
  private inBarca = false;
  private ormVisto = '';
  /** una scena del mare: l'interfaccia si fa da parte */
  private inScena = false;
  private avvisi: (() => void)[] = [];
  private ultimo = '';

  constructor(private host: IsoleHost) {
    this.m = host.map.mare!;
  }

  /** 0 chi ospita (o chi gioca da solo), 1 chi si è unito */
  private get io(): 0 | 1 {
    return this.host.guest() ? 1 : 0;
  }
  private indice(u: Unit): 0 | 1 {
    const w = this.host.world();
    return (w && u === w.hero) === this.host.guest() ? 1 : 0;
  }
  private ospite = (u: Unit) => !!u.nave && u.nave.cap !== this.indice(u);
  private amico(w: World): Unit | null {
    for (const u of w.units) if (u.kind === 'eroe' && u !== w.hero && !u.dead) return u;
    return null;
  }

  // ───────────────────────── la barca ─────────────────────────

  /** Dove sta la mia barca adesso (null: non ce l'ho, o qualcuno ci sta sopra). */
  private miaBarca(w: World): Ormeggio | null {
    const p = this.host.profile;
    if (!p.mare?.barca || w.units.some((u) => u.kind === 'eroe' && !u.dead && u.nave?.di === this.io)) return null;
    return p.mare.pos ?? this.alMolo();
  }
  private alMolo(): Ormeggio {
    const q = this.m.molo;
    // in due le barche stanno una per lato del pontile
    return this.io ? { x: q.bx, z: q.y0 - 1.15, f: q.face } : { x: q.bx, z: q.bz, f: q.face };
  }
  /** Porta la mia barca a un ormeggio (accanto a quella dell'amico, se c'è già). */
  private chiama(w: World, i: Isola | null) {
    const p = this.host.profile;
    let at = i ? { x: i.ormeggio.bx, z: i.ormeggio.bz, f: i.ormeggio.face } : this.alMolo();
    const altra = w.ormeggi[this.io ? 0 : 1];
    if (i && altra && Math.hypot(altra.x - at.x, altra.z - at.z) < 2.6) {
      // l'amico ha già ormeggiato qui: il posto libero più vicino lungo la riva
      let bd = 1e9;
      const c = at;
      for (let r = 1.5; r < 8; r += 0.5)
        for (let k = 0; k < 24; k++) {
          const an = (k / 24) * Math.PI * 2, x = c.x + Math.cos(an) * r, z = c.z + Math.sin(an) * r;
          const s = rivaAt(this.m, x, z);
          if (s > -CHIGLIA - 0.15 || s < -2.2 || Math.hypot(altra.x - x, altra.z - z) < 3.4 || r >= bd || !approdo(w, x, z)) continue;
          bd = r;
          at = { x, z, f: c.f };
        }
    }
    mareDi(p).pos = at;
    // lo sa anche il mondo di chi ospita: così l'amico la vede al posto giusto
    w.input.barca = `ormeggia:${at.x.toFixed(2)}:${at.z.toFixed(2)}:${at.f.toFixed(3)}`;
    this.host.save();
  }
  private sali(w: World, o: Ormeggio) {
    w.input.barca = `sali:${o.x.toFixed(2)}:${o.z.toFixed(2)}:${o.f.toFixed(3)}:${fatto(this.host.profile, 'faro') ? 1 : 0}`;
  }

  private scena(on: boolean) {
    this.inScena = on;
    document.body.classList.toggle('mare-scena', on);
    this.host.setModal(on);
    if (on) this.host.freezeInput();
  }
  /** una scritta che aspetta il suo turno: mai sopra una finestra o una scena */
  private avvisa(fn: () => void) {
    this.avvisi.push(fn);
  }

  // ───────────────────────── tasto "usa" ─────────────────────────

  act(): Act | null {
    return this.azione()?.a ?? null;
  }
  use(): boolean {
    const x = this.azione();
    if (!x) return false;
    x.fn();
    return true;
  }

  private azione(): { a: Act; fn: () => void } | null {
    const w = this.host.world();
    if (!w || w.d !== this.host.map || w.hero.dead) return null;
    const h = w.hero;
    if (h.x < RIVA_X - 16) return null;
    const p = this.host.profile;
    const mk = (label: string, name: string, kind: string, fn: () => void) => ({ a: { label, name, kind }, fn });
    if (h.nave) {
      if (h.nave.st !== 'bordo') return null;
      const ospite = h.nave.cap !== this.io;
      const T = tartaruga(this.host.giorno());
      if (!ospite && Math.hypot(T.x - h.x, T.z - h.z) < TARTA_R + 2.2) return mk('Saluta', fatto(p, 'tartaruga') ? 'Nonna Marea' : 'Strano isolotto', 'barca', () => this.saluta());
      const at = approdo(w, h.x, h.z);
      if (at) {
        const i = isolaAt(this.m, at.x, at.z);
        return mk('Sbarca', i ? i.name : 'Pontile', 'barca', () => (w.input.barca = 'scendi'));
      }
      if (ospite) {
        const c = this.amico(w);
        if (!c?.nave || c.nave.fermo >= 2) return mk('Prendi il timone', 'La barca è ferma', 'barca', () => (w.input.barca = 'timone'));
        return null;
      }
      if (h.nave.v < 1.3 && rivaAt(this.m, h.x, h.z) < -3) {
        const b = bancoAt(p, h.x, h.z);
        return mk('Pesca al largo', b ? 'Banco di pesci' : 'Acque profonde', 'pesca', () => this.pesca(b?.id ?? null));
      }
      return null;
    }
    // a terra: prima i posti dell'isola (sono sotto il naso), poi la barca dell'amico, la mia, l'ormeggio
    const s = postoAt(this.m, h.x, h.z);
    if (s) {
      const F = (f: Parameters<typeof fatto>[1]) => fatto(p, f);
      switch (s.id) {
        case 'diario-teodoro':
          return mk('Leggi', 'Vecchio diario', 'libro', () => this.diario());
        case 'faro':
          return F('faro') ? null : mk(F('lente') ? 'Monta la lente' : 'Sali al faro', 'Faro spento', 'faro', () => this.faro(w));
        case 'cabina':
          return F('lente') ? null : mk('Entra', 'La cabina', 'forziere', () => this.cabina(w));
        case 'santuario-maree':
          return mk(F('conche') ? 'Guarda' : 'Leggi la lastra', 'Santuario marino', 'altare', () => this.lastra());
        case 'tomba':
          return mk('Leggi', 'Pietra nel cerchio', 'altare', () => this.tomba(w));
        default:
          if (CONCA_NOME[s.id]) return mk('Suona', CONCA_NOME[s.id], 'campana', () => this.conca(w, s.id, s.x, s.z));
      }
    }
    const c = this.amico(w);
    if (c?.nave?.st === 'bordo' && c.nave.cap !== this.io && c.nave.v < 1.5) {
      const b = barcaDi(c);
      if (Math.hypot(b.x - h.x, b.z - h.z) < IMBARCO) return mk('Sali con l’amico', this.host.peer() ?? 'La barca', 'barca', () => (w.input.barca = 'ospite'));
    }
    const mia = this.miaBarca(w);
    if (mia && Math.hypot(mia.x - h.x, mia.z - h.z) < IMBARCO) return mk('Sali in barca', 'La Rondine', 'barca', () => this.sali(w, mia));
    const q = this.m.molo;
    if (mia && Math.hypot(q.bx - h.x, q.y0 + 1 - h.z) < 3)
      return mk('Richiama la barca', 'Campana del molo', 'campana', () => {
        playMare('campana');
        this.chiama(w, null);
        this.host.toast('La Rondine torna al pontile', 3, '#bff0ea');
      });
    const i = isolaAt(this.m, h.x, h.z, 0);
    if (i && Math.hypot(i.ormeggio.x + 0.5 - h.x, i.ormeggio.y + 0.5 - h.z) < 1.9)
      return mk('Suona la campana', mia ? 'Chiama la barca' : 'Il traghetto', 'campana', () => this.campana(w, i, !!mia));
    return null;
  }

  private campana(w: World, i: Isola, mia: boolean) {
    this.host.view.ow?.isole?.rintocco(w.hero.x, w.hero.z);
    playMare('campana');
    if (mia) {
      this.dopo(1.1, () => {
        this.chiama(w, i);
        w.events.push({ k: 'boom', x: i.ormeggio.bx, z: i.ormeggio.bz, r: 1.4, color: '#dff6f2' });
        this.host.toast('La corrente ti riporta la Rondine', 3, '#bff0ea');
      });
      return;
    }
    // senza barca (o con la barca in giro): Nerina viene a prenderti, gratis
    this.host.setModal(true);
    this.host.freezeInput();
    this.dopo(0.9, () => {
      const v = veloTraghetto(this.host.ui, 'Nerina ha sentito la campana e ti riporta al pontile…');
      playMare('remo');
      this.dopo(1.3, () => {
        this.host.teleport(this.m.molo.nerina.x + 1.5, this.m.molo.nerina.y + 1.5);
        playMare('remo');
      });
      this.dopo(1.9, () => {
        v.via();
        this.host.setModal(false);
      });
    });
  }

  private pagina(p: Pagina, poi?: () => void) {
    this.host.setModal(true);
    this.host.freezeInput();
    paginaMare(
      this.host.ui,
      p,
      () => {
        this.host.setModal(false);
        poi?.();
      },
      () => playMare('pagina'),
    );
  }

  /** Dà un premio unico: monete, materiali e oggetti subito, armi e armature con la loro finestra. */
  private dai(r: Premio): { doni: { id?: string; text: string }[]; poi: () => void } {
    const p = this.host.profile;
    this.host.addCoins(r.coins);
    const doni: { id?: string; text: string }[] = [{ text: `+${r.coins} monete` }];
    for (const m of addMats(p, r.mats ?? [])) doni.push({ id: m.id, text: `${MAT_BY_ID[m.id].name} ×${m.n}` });
    for (const it of r.items ?? []) {
      const k = this.host.addItem(it.id, it.n);
      if (k) doni.push({ id: it.id, text: `${ITEM_BY_ID[it.id].name} ×${k}` });
    }
    this.host.save();
    return {
      doni,
      poi: () => {
        if (r.arma) this.host.grantWeapon(r.arma);
        if (r.gear) this.host.grantGear(r.gear);
      },
    };
  }

  // ───────────────────────── il mistero ─────────────────────────

  private diario() {
    segna(this.host.profile, 'diario');
    this.host.save();
    playMare('pagina');
    this.pagina({ sopra: 'Scoglio del Faro', titolo: 'Il diario di Teodoro', testi: TESTI.diario, tono: 'carta', fine: 'Chiudi il diario' });
  }

  private nemiciVicini(w: World, x: number, z: number, r: number) {
    return w.units.some((u) => u.team === 'mostri' && !u.dead && Math.hypot(u.x - x, u.z - z) < r);
  }

  private cabina(w: World) {
    const h = w.hero;
    if (this.nemiciVicini(w, h.x, h.z, 7)) {
      this.host.toast('La ciurma fa ancora la guardia: prima falla riposare', 3, '#ffb8a0');
      return;
    }
    if (!segna(this.host.profile, 'lente')) return;
    playMare('scoperta');
    const d = this.dai(premio('lente', Math.random));
    d.doni.unshift({ text: 'La lente del faro' });
    this.pagina({ sopra: 'Cabina del capitano', titolo: 'La lente rubata', testi: [TESTI.lente], doni: d.doni, fine: 'La riporto al suo posto' }, d.poi);
  }

  private faro(w: World) {
    const p = this.host.profile;
    if (!fatto(p, 'lente')) {
      this.pagina({ sopra: 'Scoglio del Faro', titolo: 'Una torre senza luce', testi: [`La scala regge, la lampada ha ancora olio. Ma il telaio in cima è vuoto: qualcuno ha portato via la lente.${fatto(p, 'diario') ? ' Teodoro parla di un galeone senza bandiera…' : ' Forse il guardiano ha lasciato scritto qualcosa in casa.'}`], tono: 'carta' });
      return;
    }
    if (!segna(p, 'faro')) return;
    this.host.save();
    this.scena(true);
    const V = this.host.view, I = V.ow?.isole;
    const fx = w.hero.x, fz = w.hero.z;
    // si sale: la camera va in cima, la lampada prende, il fascio parte e si vede la nebbia aprirsi
    scena.parti(luogo('faro', 3.4), { meta: { x: fx, z: fz - 4, y: 3 } });
    playMare('lente');
    this.dopo(1.1, () => {
      if (I) {
        I.accensione = 0;
        I.faro = true;
      }
      playMare('faro');
      w.events.push({ k: 'scuoti', amount: 0.3 });
      for (let k = 0; k < 3; k++) this.dopo(0.9 + k * 0.35, () => w.events.push({ k: 'boom', x: fx, z: fz - 3, r: 3 + k * 2, color: '#ffe9b0' }));
    });
    this.dopo(4.4, () => {
      scena.salta();
      scena.parti(luogo('nebbia', 4.6), { meta: { x: BANCO.x - 6, z: BANCO.z - 2 } });
      playMare('onda');
    });
    this.dopo(5.3, () => V.ow?.mare?.dirada(true));
    this.dopo(10, () => {
      this.acceso = true;
      this.scena(false);
      this.host.flash('Il faro è acceso: a sud la nebbia si è aperta', 'ult');
    });
  }

  private lastra() {
    const ok = fatto(this.host.profile, 'conche');
    playMare('pagina');
    this.pagina({ sopra: 'Atollo delle Conche', titolo: 'Santuario delle maree', testi: ok ? ['L’ostrica è aperta e la laguna canta piano. Per oggi la marea non ha altro da dire.'] : TESTI.lastra, tono: 'carta', fine: ok ? undefined : 'Ho capito' });
  }

  private conca(w: World, id: string, x: number, z: number) {
    const p = this.host.profile;
    playMare(id === 'conca-gigante' ? 'conca1' : id === 'conca-bimbo' ? 'conca2' : 'conca3');
    w.events.push({ k: 'boom', x, z: z - 1, r: id === 'conca-gigante' ? 3.4 : id === 'conca-bimbo' ? 1.8 : 2.6, color: '#bff0ea' });
    if (fatto(p, 'conche')) return;
    const r = suona(this.seq, id);
    this.seq = r.seq;
    if (r.esito === 'male') {
      this.dopo(0.9, () => {
        playMare('stonata');
        this.host.toast('Le voci si spengono: l’ordine non è quello giusto', 3, '#ffb8a0');
      });
      return;
    }
    if (r.esito === 'bene') {
      this.host.toast(`La laguna risponde… (${r.seq.length} di ${CONCHE.length})`, 3, '#bff0ea');
      return;
    }
    if (!segna(p, 'conche')) return;
    this.seq = [];
    this.host.save();
    const s = this.m.posti.find((q) => q.id === 'santuario-maree')!;
    const V = this.host.view, I = V.ow?.isole;
    this.scena(true);
    this.dopo(1.0, () => {
      scena.parti(luogo('santuario', 2.8), { meta: { x: s.x, z: s.z - 0.5 } });
      playMare('santuario');
      if (I) I.aperto = true;
      w.events.push({ k: 'scuoti', amount: 0.25 });
    });
    for (let k = 0; k < 4; k++) this.dopo(1.8 + k * 0.45, () => w.events.push({ k: 'boom', x: s.x, z: s.z - 1, r: 1.6 + k * 0.9, color: k % 2 ? '#8affea' : '#ffe0f0' }));
    this.dopo(4.6, () => {
      this.scena(false);
      const d = this.dai(premio('conche', Math.random));
      this.pagina({ sopra: 'Atollo delle Conche', titolo: 'La marea ha risposto', testi: [TESTI.conche], doni: d.doni, tono: 'luce', fine: 'Grazie, mare' }, d.poi);
    });
  }

  private tomba(w: World) {
    const p = this.host.profile;
    if (fatto(p, 'verita')) {
      this.pagina({ sopra: 'Isola Senza Nome', titolo: 'Livia', testi: [fatto(p, 'nerina') ? 'Qualcuno ha lasciato un mazzo di fiori di campo. Nerina è già passata di qui.' : 'La luce del faro passa sulla pietra, ogni tanto, come una carezza. Nerina dovrebbe saperlo.'], tono: 'luce' });
      return;
    }
    if (this.nemiciVicini(w, w.hero.x, w.hero.z, 6)) {
      this.host.toast('Non con quei mostri attorno', 2.5, '#ffb8a0');
      return;
    }
    if (!segna(p, 'verita')) return;
    playMare('santuario');
    const d = this.dai(premio('verita', Math.random));
    this.pagina({ sopra: 'Isola Senza Nome', titolo: 'La verità di Teodoro', testi: TESTI.verita, doni: d.doni, tono: 'luce', fine: 'Riposa, Livia' }, d.poi);
  }

  // ───────────────────────── Nerina ─────────────────────────

  parla() {
    const w = this.host.world();
    if (!w) return;
    const p = this.host.profile;
    this.host.setModal(true);
    this.host.freezeInput();
    const npc = NPCS.nerina;
    const chiudi = { kind: 'chiudi' as const, label: 'A presto' };
    const mostra = (text: string, choices: { label: string; fn: () => void; primario?: boolean }[]) =>
      dialogueBox(this.host.ui, { npc, text, choices: [...choices.map((c, i) => ({ kind: 'mare' as const, id: String(i), label: c.label })), chiudi] }, (c) => {
        this.host.setModal(false);
        if (c.kind === 'mare') choices[Number(c.id)]?.fn();
      });
    if (fatto(p, 'verita') && !fatto(p, 'nerina')) {
      mostra('Hai la faccia di chi ha visto qualcosa laggiù. Siediti. Racconta.', [
        {
          label: 'Racconta di Livia',
          fn: () => {
            if (!segna(p, 'nerina')) return;
            const d = this.dai(premio('nerina', Math.random));
            this.pagina({ sopra: 'Pontile di Nerina', titolo: 'La luce accesa', testi: [TESTI.nerina], doni: d.doni, tono: 'luce', fine: 'Abbracciala' });
          },
        },
      ]);
      return;
    }
    if (!p.mare?.barca) {
      const no = barcaBlocco(p);
      mostra(
        `La vedi, lì sulla sabbia? È la Rondine. Ha girato tutto il Mare delle Nebbie, prima che la nebbia girasse lei. Mi mancano ${BARCA_MAT['ferro-grezzo']} pepite di ferro grezzo per i chiodi e ${BARCA_MONETE} monete per tela e pece. Poi è tua.`,
        [
          {
            label: no ? no : `Rimettila in mare (${BARCA_MONETE} monete, ${BARCA_MAT['ferro-grezzo']} ferro grezzo)`,
            fn: () => {
              if (no) this.host.toast('Il ferro grezzo si trova nelle vene dei Prati e del Bosco', 3.5, '#ffd9a0');
              else this.ripara(w);
            },
          },
          { label: 'Cosa c’è là fuori?', fn: () => this.voci() },
        ],
      );
      return;
    }
    mostra(this.consiglio(), [{ label: 'Cosa c’è là fuori?', fn: () => this.voci() }]);
  }

  private consiglio(): string {
    const p = this.host.profile;
    if (fatto(p, 'nerina')) return 'La sera guardo la luce che gira e mi sembra meno buio. Vai, vai: il mare oggi è buono.';
    if (fatto(p, 'faro')) return 'Hai acceso il faro! A sud-est la nebbia si è aperta: non ho mai visto cosa c’è sotto. Nessuno, che io sappia.';
    if (fatto(p, 'lente')) return 'Quella lente… riportala in cima al faro, sullo scoglio qui davanti. È da quando ero bambina che non lo vedo acceso.';
    return this.ultimo === 'consiglio' ? 'Tieni dritta la prua e la vela si gonfia da sola. Se la barca resta da qualche parte, suona la campana: la corrente la riporta.' : ((this.ultimo = 'consiglio'), 'Dove la schiuma fa un anello c’è uno scoglio: giragli attorno. E se girano i gabbiani, sotto c’è il banco: butta la lenza.');
  }

  private voci() {
    this.host.setModal(true);
    const p = this.host.profile;
    const testo = nota(p, 'faro')
      ? 'Oltre il faro, a sud, c’è una secca dove un galeone si è spezzato in due. A nord-est un atollo che canta quando gira il vento. E poi la nebbia, quella che non si alza mai.'
      : 'Il primo scoglio è dritto davanti al pontile: c’è un faro, ma è spento da prima che nascessi. Mio nonno diceva: leggi sempre quello che scrive un guardiano.';
    dialogueBox(this.host.ui, { npc: NPCS.nerina, text: testo, choices: [{ kind: 'chiudi', label: 'Terrò gli occhi aperti' }] }, () => this.host.setModal(false));
  }

  /** La Rondine scivola dalla spiaggia all'acqua. */
  private ripara(w: World) {
    this.host.save();
    if (!riparaBarca(this.host.profile)) return;
    this.host.save();
    this.varo = 0;
    this.scena(true);
    const q = this.m.molo;
    scena.parti(luogo('varo', 4.3), { meta: { x: RIVA_X + 3, z: q.bz + 1 } });
    for (const d of [0.1, 0.55, 1.0]) this.dopo(d, () => playMare('martello'));
    this.dopo(1.5, () => playMare('varo'));
    this.dopo(2.75, () => {
      w.events.push({ k: 'boom', x: RIVA_X + 5.4, z: q.bz + 1.6, r: 2.2, color: '#dff6f2' });
      w.events.push({ k: 'scuoti', amount: 0.22 });
      playMare('tuffo');
    });
    this.dopo(5.2, () => {
      this.varo = -1;
      this.scena(false);
      this.host.flash('La Rondine è tua: ti aspetta al pontile', 'ult');
    });
  }

  // ───────────────────────── al largo ─────────────────────────

  private pesca(banco: string | null) {
    const p = this.host.profile;
    let id: string | undefined;
    if (banco) {
      const r = Math.random();
      id = r < 0.018 ? 're-abissi' : r < 0.26 ? 'pesce-vela' : r < 0.66 ? 'dentice' : 'sgombro';
      pescaBanco(p, banco);
    }
    this.host.fish(id);
  }

  private saluta() {
    const p = this.host.profile;
    const I = this.host.view.ow?.isole;
    if (I) I.saluto = 1;
    playMare('tartaruga');
    const prima = !fatto(p, 'tartaruga');
    const g = donoTarta(p, this.host.giorno(), Math.random);
    this.host.save();
    if (prima) this.dopo(1.6, () => this.host.flash('L’isolotto apre un occhio: è Nonna Marea!', 'ult'));
    if (g?.length) this.dopo(prima ? 3.2 : 1.4, () => this.host.toast(`Nonna Marea ti lascia: ${g.map((m) => `${MAT_BY_ID[m.id].name} ×${m.n}`).join(', ')}`, 4.5, '#bff0ea'));
    else if (!g) this.dopo(1.2, () => this.host.toast('Nonna Marea ti strizza l’occhio. Torna domani', 3, '#bff0ea'));
  }

  // ───────────────────────── a ogni fotogramma ─────────────────────────

  private dopo(t: number, fn: () => void) {
    this.coda.push({ t, fn });
  }

  tick(dt: number) {
    for (const c of this.coda) c.t -= dt;
    const pronti = this.coda.filter((c) => c.t <= 0);
    if (pronti.length) {
      this.coda = this.coda.filter((c) => c.t > 0);
      for (const c of pronti) c.fn();
      // con una finestra o una scena aperta il mondo è fermo: gli effetti partono da qui
      if (this.host.busy()) this.host.eventi();
    }
    const w = this.host.world();
    const fuori = !!w && w.d === this.host.map;
    const nave = fuori ? w!.hero.nave : undefined;
    if (!!nave !== this.inBarca) {
      this.inBarca = !!nave;
      document.body.classList.toggle('in-barca', this.inBarca);
    }
    if (!fuori || !w) return;
    const V = this.host.view, O = V.ow, p = this.host.profile;
    if (!O?.mare || !O.isole || !V.barche) return;
    V.barche.ospite = this.ospite;
    // la mia barca lasciata a riva: la posizione vera la sa il mondo, il profilo la ricorda
    const o = w.ormeggi[this.io];
    const ok = o ? `${o.x},${o.z}` : '';
    if (ok !== this.ormVisto && ((this.ormVisto = ok), o) && p.mare?.barca) {
      p.mare.pos = { x: o.x, z: o.z, f: o.f };
      this.host.save();
    }
    if (!this.host.guest() && !o && p.mare?.barca && !w.units.some((u) => u.nave?.di === 0)) w.ormeggi[0] = p.mare.pos ?? null;
    // cosa si vede fermo a riva: la mia, quella dell'amico, o la Rondine da riparare
    const ferme = V.barche.ferme;
    ferme.length = 0;
    const mia = this.miaBarca(w);
    if (this.varo >= 0) {
      this.varo += dt;
      const k = Math.max(0, Math.min(1, (this.varo - 1.6) / 2.6)), e = k * k * (3 - 2 * k), a = this.alMolo(), b = SECCO;
      ferme.push({ chiave: 'n' + this.io, x: b.x + (a.x - b.x) * e, z: b.z + (a.z - b.z) * e, f: b.f + (a.f - b.f) * e, asecco: Math.max(0, 1 - Math.max(0, k - 0.12) * 3) });
    } else if (mia) ferme.push({ ...mia, chiave: 'n' + this.io });
    else if (!p.mare?.barca) ferme.push({ ...SECCO, chiave: 'secco', asecco: 1 });
    const altra = w.ormeggi[this.io ? 0 : 1];
    if (altra && this.host.peer()) ferme.push({ ...altra, chiave: 'n' + (this.io ? 0 : 1) });

    const h = w.hero;
    this.t += dt;
    if (nave) this.suoni(dt, nave.st === 'bordo' ? nave : null);
    if (this.t < 0.2) return;
    this.t = 0;
    const g = this.host.giorno();
    O.isole.giorno = g;
    O.isole.aperto = fatto(p, 'conche');
    const on = fatto(p, 'faro');
    if (on && O.isole.accensione < 0) O.isole.faro = true;
    if (on !== this.acceso && !this.inScena) {
      this.acceso = on;
      O.mare.dirada(on, true);
    }
    if (g !== this.giornoCasse) {
      this.giornoCasse = g;
      this.tutte = casse(this.m, g);
    }
    if (this.avvisi.length && !this.host.busy()) this.avvisi.shift()!();
    if (h.x < RIVA_X - 40) return;
    O.isole.casse = this.tutte.filter((c) => !cassaPresa(p, g, c.i));
    O.mare.banchi = new Set(banchiPronti(p).map((b) => b.id));
    // casse alla deriva: ci si passa sopra
    if (nave?.st === 'bordo' && nave.cap === this.io && !this.host.busy())
      for (const c of O.isole.casse) {
        if (Math.hypot(c.x - h.x, c.z - h.z) > 1.9) continue;
        const r = ripesca(p, g, c.i, Math.random);
        if (!r) continue;
        this.host.addCoins(r.coins);
        this.host.save();
        playMare('cassa');
        w.events.push({ k: 'boom', x: c.x, z: c.z, r: 1.2, color: '#dff6f2' });
        this.host.toast(`Ripescata una cassa: +${r.coins} monete${r.mats.map((m) => `, ${MAT_BY_ID[m.id].name} ×${m.n}`).join('')}`, 4, '#ffe7a8');
        break;
      }
    // le isole si scoprono mettendoci piede
    const i = !nave && rivaAt(this.m, h.x, h.z) > 0 ? isolaAt(this.m, h.x, h.z, 2) : null;
    this.visto = i;
    if ((i?.id ?? null) !== this.isola) {
      this.isola = i?.id ?? null;
      if (i) {
        const nuova = scopri(p, i.id);
        this.host.intro(i.name, nuova ? ISOLA_RIGA[i.id] : `Mostri di livello ${i.tier}`);
        if (nuova) {
          this.host.save();
          this.host.carta();
          playMare('scoperta');
          this.dopo(2.4, () => this.avvisa(() => this.host.toast(`${i.name}: segnata sulla carta`, 3, '#bff0ea')));
        }
      }
    }
  }
  private tutte: { i: number; x: number; z: number }[] = [];

  private suoni(dt: number, n: { v: number; remi: number; vela: number } | null) {
    if (!n) return;
    const f = n.remi * (1 - n.vela * 0.85);
    if (f > 0.15) {
      this.remo += dt * (2.2 + f * 2.4);
      if (this.remo > Math.PI * 2) {
        this.remo -= Math.PI * 2;
        playMare('remo', 0.5 + f * 0.5);
      }
    }
    this.ondaT -= dt * (0.4 + n.v * 0.22);
    if (this.ondaT <= 0) {
      this.ondaT = 1.6 + Math.random() * 1.2;
      playMare('onda', 0.35 + n.v * 0.07);
    }
  }

  /** Rumori e avvisi della barca (arrivano dal mondo, anche a chi si è unito). */
  onEvent(e: Extract<GameEvent, { k: 'barca' }> & { p2?: boolean }) {
    const w = this.host.world();
    if (!w) return;
    const d = Math.hypot(e.x - w.hero.x, e.z - w.hero.z);
    if (d > 16) return;
    const mio = !!e.p2 === this.host.guest();
    if (e.what === 'sale' || e.what === 'scende') playMare('salto');
    else if (e.what === 'urto') playMare('urto', e.f ?? 0.6);
    else if (e.what === 'largo' && mio) this.host.toast('La nebbia si chiude: più in là non si torna. La corrente ti gira la prua', 4, '#d8e8ea');
    else if (e.what === 'banco' && mio) this.host.toast('Nebbia fitta come un muro: senza una luce che faccia strada non si passa', 4.5, '#d8e8ea');
    else if (e.what === 'timone' && mio) this.host.toast('Il timone è tuo', 2, '#bff0ea');
  }

  /** In barca non si cavalca, e lo stesso vale mentre si sale e si scende (per `rideBlock`). */
  get aBordo(): boolean {
    return !!this.host.world()?.hero.nave;
  }

  private qui = { x: 0, z: 0 };
  /** Dove si vede un eroe: a bordo sta al suo posto (a poppa chi voga, sul banco l'ospite). */
  dove(u: Unit): { x: number; z: number } {
    if (u.nave?.st !== 'bordo') return u;
    const o = this.ospite(u) ? 0.25 : -1.2;
    this.qui.x = u.x + Math.sin(u.face) * o;
    this.qui.z = u.z + Math.cos(u.face) * o;
    return this.qui;
  }

  /** Il nome e il livello dell'isola su cui ci si trova (per l'HUD), oppure null. */
  luogo(): { name: string; tier: number } | null {
    return this.visto ? { name: this.visto.name, tier: this.visto.tier } : null;
  }

  // ───────────────────────── carta ─────────────────────────

  /** Un punto di un'isola non ancora scoperta: sulla carta non si segna niente. */
  nascosto(x: number, z: number): boolean {
    if (x < RIVA_X) return false;
    const i = isolaAt(this.m, x, z, 6);
    return !!i && !nota(this.host.profile, i.id);
  }

  mapMarks(): { x: number; z: number; r: number; color: string; glyph: string; label?: string; labelColor?: string; ring?: number }[] {
    const p = this.host.profile;
    const w = this.host.world();
    const q = this.m.molo;
    const out: ReturnType<Isole['mapMarks']> = [{ x: q.x0 + 1, z: MOLO_Y + 1, r: 6, color: '#7fe0d8', glyph: '⚓', label: 'Pontile di Nerina', labelColor: '#bff0ea' }];
    for (const i of this.m.isole) if (nota(p, i.id)) out.push({ x: i.x, z: i.y, r: 5, color: '#ffe7a8', glyph: '', label: i.name, labelColor: '#ffe7a8' });
    const b = w && this.miaBarca(w);
    if (b && Math.hypot(b.x - q.bx, b.z - q.bz) > 8) out.push({ x: b.x, z: b.z, r: 6, color: '#3a7a8a', glyph: '⛵', label: 'La Rondine', labelColor: '#eadfc4' });
    return out;
  }

  /**
   * Colora il mare della carta: chiaro a riva, profondo al largo, con le onde tratteggiate e la nebbia
   * ai bordi. Le isole mai viste non compaiono (nemmeno i loro bassi fondali).
   */
  colora(px: Uint32Array, intera: Uint32Array) {
    const d = this.host.map, p = this.host.profile;
    const ignote = this.m.isole.filter((i) => !nota(p, i.id));
    const col = (r: number, g: number, b: number) => (0xff000000 | (Math.max(0, Math.min(255, b)) << 16) | (Math.max(0, Math.min(255, g)) << 8) | Math.max(0, Math.min(255, r))) >>> 0;
    for (let y = 0; y < d.h; y++)
      for (let x = RIVA_X; x < d.w; x++) {
        const i = y * d.w + x;
        const cieca = ignote.some((q) => (q.x - x) ** 2 + (q.y - y) ** 2 < (q.r + 7) ** 2);
        const s = cieca ? -14 : rivaAt(this.m, x + 0.5, y + 0.5);
        if (s > 0.5) {
          px[i] = intera[i];
          continue;
        }
        if (d.tiles[i] === 1) {
          px[i] = col(138, 100, 62);
          continue;
        }
        const k = Math.max(0, Math.min(1, -s / 9));
        const tr = (x * 2 + Math.round(Math.sin(y * 0.9) * 2) + y * 7) % 23 < 3 && y % 5 === 0 ? 14 : 0;
        const n = Math.max(0, Math.min(1, (largo(x, y) - 0.86) * 1.4)) * 0.8;
        const c = [96 - k * 70, 158 - k * 90, 158 - k * 58].map((v, q) => v + tr + ([150, 168, 176][q] - v) * n);
        px[i] = col(Math.round(c[0]), Math.round(c[1]), Math.round(c[2]));
      }
  }
  /** per le prove */
  get mare() {
    return this.m;
  }
}

/** dove sta la Rondine prima che Nerina la ripari: tirata in secco sulla sabbia, accanto al pontile */
const SECCO: Ormeggio = { x: RIVA_X - 0.6, z: MOLO_Y + 5.6, f: 1.05 };
