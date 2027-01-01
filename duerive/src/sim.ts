// La partita, senza grafica: passo fisso, stesso risultato con lo stesso seme.
// x va da -10 a 10, z da -23 (nemico) a 23 (giocatore). Il fiume sta attorno a z = 0.
import { CARTE, EROI, POSTI, TORRI, forza, type Combattente, type IdCarta, type IdEroe, type IdFigura, type IdTorre } from './carte';

/** distanza fatta solo di somme e radice: identica su ogni telefono, così in due si vede la stessa partita */
const ip = (a: number, b: number) => Math.sqrt(a * a + b * b);

export const PASSO = 1 / 30;
export const MX = 10, MZ = 23, FIUME = 1.5;
/** tre ponti: x del centro, mezza larghezza, quante crepe regge prima di crollare */
export const PONTI = [{ x: -7.2, l: 1.2, regge: 2 }, { x: 0, l: 2.1, regge: 5 }, { x: 7.2, l: 1.2, regge: 2 }];
/** fin dove si può schierare quando una striscia nemica si apre */
export const APERTA = 9;
export const CORSIA = 3.6;
/** le tre strisce del campo: -1 sinistra, 0 centro, 1 destra */
export const corsia = (x: number) => (x < -CORSIA ? -1 : x > CORSIA ? 1 : 0) as -1 | 0 | 1;
const vicino = (x: number) => { let b = 0; PONTI.forEach((p, i) => { if (Math.abs(x - p.x) - p.l < Math.abs(x - PONTI[b].x) - PONTI[b].l) b = i; }); return b; };
/** difese per parte: tre avamposti e il galeone */
export const N_TORRI = 4;
export const DURATA = 180, SUPPLEMENTARI = 60;
export const ENERGIA_MAX = 10, RICARICA = 2.6;
export const PONTE_GIU = 14, RITORNO_EROE = 12;
/** dove si combatte. Solo la marea cambia le regole: ogni tanto copre i due ponticelli */
export type Campo = 'isola' | 'notte' | 'neve' | 'marea';
export const MAREA = { ogni: 34, avviso: 4, dura: 9 };
/** quanto corre e colpisce più in fretta chi sente il tamburo */
export const RITMO = 1.35;
/** mezza larghezza dell'onda e sua velocità */
export const ONDA_L = 2.6, ONDA_V = 7;

export type Lato = 0 | 1;
export interface Corpo {
  id: number; lato: Lato; figura: IdFigura;
  genere: 'truppa' | 'edificio' | 'torre' | 'eroe';
  c: Combattente; k: number;
  x: number; z: number; px: number; pz: number;
  /** direzione in cui guarda */
  dx: number; dz: number;
  hp: number; hpMax: number;
  nasce: number; eta: number;
  mira: number; pausa: number; colpo: number; cerca: number;
  gelo: number; stordito: number;
  ponte: number; riva: number;
  muove: boolean;
  corsia?: -1 | 0 | 1;
  sveglia: boolean;
  ordine?: { x: number; z: number; fermo: boolean; /** nemico da inseguire */ chi?: number };
  prossimo: number;
  /** 0 in vista, 1 invisibile, 2 sottoterra */ nascosto: 0 | 1 | 2;
  /** secondi di ritmo che restano dal tamburo */ ritmo: number;
  /** castoro: ponte scelto (-1 nessuno), secondi di lavoro che restano */ cantiere: number; lavora: number;
}
export interface Proiettile {
  id: number; lato: Lato; da: IdFigura; mira: number; x: number; z: number; px: number; pz: number;
  tx: number; tz: number; v: number; danno: number; area: number; crepe: number; lungo: number; fatto: number; alto: boolean; padrone: number; inVolo: boolean;
}
interface Ritardo { t: number; lato: Lato; che: IdCarta | IdEroe; x: number; z: number; dx: number; dz: number; k: number }
export interface Ponte { giu: number; crepe: number; /** rinforzo del castoro: assorbe le crepe */ forte: number }
export interface Onda { lato: Lato; x: number; z: number; px: number; pz: number; dz: number; resta: number; danno: number; presi: Set<number> }
export interface Falco { lato: Lato; x: number; z: number; px: number; pz: number; dx: number; dz: number; resta: number; danno: number; presi: Set<number> }
export interface Mano {
  lato: Lato; energia: number; mano: IdCarta[]; coda: IdCarta[];
  livelli: Partial<Record<IdCarta, number>>; eroe: IdEroe; livEroe: number; livTorri: number;
  carica: number; ritorno: number; corone: number; eroeId: number;
}
export type Evento =
  | { t: 'schiera'; id: number } | { t: 'gesto'; id: number; mira: number } | { t: 'spara'; p: number; id: number }
  | { t: 'colpito'; id: number; danno: number; da: IdFigura | 'falco' | 'martello' | 'fiume'; /** da che parte arriva la botta */ dx: number; dz: number } | { t: 'morto'; id: number; c: Corpo }
  | { t: 'impatto'; x: number; z: number; r: number; da: IdFigura; lato: Lato; /** chi l'ha preso, se è uno solo */ id?: number }
  | { t: 'magia'; carta: IdCarta; x: number; z: number; r: number; tra: number; lato: Lato }
  | { t: 'crepa'; ponte: number } | { t: 'crollo'; ponte: number } | { t: 'riparato'; ponte: number }
  | { t: 'suprema'; id: number; eroe: IdEroe; lato: Lato; x: number; z: number; dx: number; dz: number }
  | { t: 'martello'; x: number; z: number; r: number; lato: Lato } | { t: 'falco'; lato: Lato }
  | { t: 'torre'; id: number; lato: Lato; galeone: boolean } | { t: 'sveglia'; id: number }
  | { t: 'cura'; id: number; chi: number[] } | { t: 'scava'; id: number } | { t: 'emerge'; id: number } | { t: 'svelato'; id: number }
  | { t: 'lavora'; id: number; ponte: number } | { t: 'rinforzo'; ponte: number; lato: Lato } | { t: 'onda'; lato: Lato; x: number; z: number } | { t: 'marea'; fase: 'avviso' | 'alta' | 'bassa' }
  | { t: 'doppia' } | { t: 'supplementari' } | { t: 'fine'; esito: -1 | 0 | 1 };

export interface Schieramento {
  mazzo: IdCarta[]; livelli?: Partial<Record<IdCarta, number>>; eroe: IdEroe; livEroe?: number; livTorri?: number;
}

export function caso(seme: number) {
  let a = seme >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/** distanza fra un punto e l'asse di un corpo: per quasi tutti è il centro, per il galeone un segmento */
export const scarto = (x: number, z: number, b: Corpo) => ip(Math.max(0, Math.abs(b.x - x) - (b.c.mezza ?? 0)), b.z - z);
const stringi = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
/** +1 per il giocatore (in basso), -1 per il nemico */
export const verso = (l: Lato) => (l === 0 ? 1 : -1);

export class Partita {
  t = 0;
  corpi: Corpo[] = [];
  proiettili: Proiettile[] = [];
  falchi: Falco[] = [];
  onde: Onda[] = [];
  /** marea: t = secondi alla prossima salita, oppure quanto resta alta */
  marea = { alta: false, t: MAREA.ogni, detto: false };
  ponti: Ponte[] = PONTI.map(() => ({ giu: 0, crepe: 0, forte: 0 }));
  mani: [Mano, Mano];
  eventi: Evento[] = [];
  fase: 'normale' | 'supplementari' | 'finita' = 'normale';
  esito: -1 | 0 | 1 = 0;
  doppia = false;
  rnd: () => number;
  private n = 1;
  private ritardi: Ritardo[] = [];
  private perId = new Map<number, Corpo>();

  /** questo ponte adesso non si passa: crollato, o sotto la marea */
  chiuso(i: number) { return this.ponti[i].giu > 0 || (this.marea.alta && i !== 1); }

  constructor(a: Schieramento, b: Schieramento, seme = 1, public campo: Campo = 'isola') {
    this.rnd = caso(seme);
    this.mani = [this.nuovaMano(0, a), this.nuovaMano(1, b)];
    for (const l of [0, 1] as Lato[]) {
      const s = verso(l), k = forza(this.mani[l].livTorri);
      for (const p of POSTI) {
        const t = this.metti(p.id, 'torre', TORRI[p.id], l, p.x * s, p.z * s, k, 0);
        if (p.id === 'galeone') t.sveglia = false; else t.corsia = corsia(t.x);
      }
      this.chiamaEroe(l, 0);
    }
  }

  private nuovaMano(lato: Lato, s: Schieramento): Mano {
    const m = [...s.mazzo];
    for (let i = m.length - 1; i > 0; i--) { const j = Math.floor(this.rnd() * (i + 1)); [m[i], m[j]] = [m[j], m[i]]; }
    return { lato, energia: 5, mano: m.slice(0, 4), coda: m.slice(4), livelli: s.livelli ?? {}, eroe: s.eroe, livEroe: s.livEroe ?? 1, livTorri: s.livTorri ?? 1, carica: 0, ritorno: 0, corone: 0, eroeId: 0 };
  }

  corpo(id: number) { return this.perId.get(id); }
  eroe(l: Lato) { return this.perId.get(this.mani[l].eroeId); }

  private metti(figura: IdFigura, genere: Corpo['genere'], c: Combattente, lato: Lato, x: number, z: number, k: number, nasce: number): Corpo {
    const hp = Math.round(c.hp * k);
    const o: Corpo = {
      id: this.n++, lato, figura, genere, c, k, x, z, px: x, pz: z, dx: 0, dz: -verso(lato), hp, hpMax: hp, nasce, eta: 0,
      mira: 0, pausa: 0, colpo: -1, cerca: 0, gelo: 0, stordito: 0, ponte: -1, riva: z >= 0 ? 1 : -1, muove: false, sveglia: true, prossimo: 0, nascosto: 0, ritmo: 0, cantiere: -2, lavora: 0,
    };
    this.corpi.push(o); this.perId.set(o.id, o);
    return o;
  }

  private chiamaEroe(l: Lato, nasce: number) {
    const m = this.mani[l], e = EROI[m.eroe], s = verso(l);
    const o = this.metti(m.eroe, 'eroe', e.corpo, l, 5 * s, 17 * s, forza(m.livEroe), nasce);
    o.ordine = { x: 0, z: 4.6 * s, fermo: false };
    m.eroeId = o.id; m.ritorno = 0;
    if (nasce) this.eventi.push({ t: 'schiera', id: o.id });
  }

  // ---------- quello che un giocatore può fare ----------

  /** si può mettere qui questa carta? */
  valido(l: Lato, id: IdCarta, x: number, z: number): boolean {
    if (Math.abs(x) > MX - 0.3 || Math.abs(z) > MZ - 0.3) return false;
    if (CARTE[id].tipo === 'magia') return true;
    const s = verso(l), zz = z * s;
    if (zz < FIUME + 0.2) {
      // quando cade un avamposto, la sua striscia di campo nemico si apre
      const lib = !this.corpi.some((c) => c.genere === 'torre' && c.lato !== l && c.corsia === corsia(x));
      if (!(lib && zz < -FIUME - 0.2 && zz > -APERTA)) return false;
    }
    const r = CARTE[id].corpo!.raggio * 0.6;
    return !this.corpi.some((c) => (c.genere === 'torre' || c.genere === 'edificio') && scarto(x, z, c) < c.c.raggio + r);
  }

  gioca(l: Lato, id: IdCarta, x: number, z: number): boolean {
    const m = this.mani[l], i = m.mano.indexOf(id), carta = CARTE[id];
    if (this.fase === 'finita' || i < 0 || m.energia < carta.costo || !this.valido(l, id, x, z)) return false;
    m.energia -= carta.costo;
    m.mano[i] = m.coda.shift()!;
    m.coda.push(id);
    const k = forza(m.livelli[id] ?? 1);
    if (carta.magia) {
      const g = carta.magia;
      this.eventi.push({ t: 'magia', carta: id, x, z, r: g.raggio, tra: g.ritardo, lato: l });
      this.ritardi.push({ t: g.ritardo, lato: l, che: id, x, z, dx: 0, dz: 0, k });
      return true;
    }
    this.schiera(l, id, x, z, k);
    return true;
  }

  schiera(l: Lato, id: IdCarta, x: number, z: number, k = 1) {
    const carta = CARTE[id], n = carta.quanti ?? 1, s = verso(l);
    for (let j = 0; j < n; j++) {
      const a = (j / n) * Math.PI * 2 + (n === 2 ? 0 : 0.6), r = n > 1 ? 0.55 + n * 0.06 : 0;
      const o = this.metti(id, carta.tipo === 'edificio' ? 'edificio' : 'truppa', carta.corpo!, l,
        stringi(x + Math.round(Math.cos(a) * r * 1000) / 1000, -MX + 0.4, MX - 0.4), stringi(z + Math.round(Math.sin(a) * r * 1000) / 1000, -MZ + 0.4, MZ - 0.4), k, 0.9 + j * 0.08);
      if (!o.c.vola && Math.abs(o.z) < FIUME + 0.1) o.z = o.pz = (FIUME + 0.1) * (z === 0 ? s : Math.sign(z));
      o.riva = Math.sign(o.z) || s;
      if (carta.genera) o.prossimo = 1.5;
      if (o.c.velato) o.nascosto = 1;
      this.eventi.push({ t: 'schiera', id: o.id });
    }
  }

  /** l'ordine del giocatore vale subito: se il colpo è appena partito, l'eroe lo lascia a metà */
  private interrompi(e: Corpo) { if (e.colpo > e.c.gesto * 0.35) { e.colpo = -1; e.pausa = 0.25; } if (e.colpo < 0) e.mira = 0; }
  /** manda l'eroe addosso a un nemico, e lo insegue finché cade */
  attacca(l: Lato, id: number) {
    const e = this.eroe(l), b = this.perId.get(id);
    if (!e || !b || b.lato === l || b.hp <= 0 || !this.puoColpire(e, b)) return false;
    if (e.mira !== id) this.interrompi(e);
    e.ordine = { x: b.x, z: b.z, fermo: true, chi: id };
    return true;
  }
  /** la strada fino a un punto, per disegnarla: dritta, o passando dal ponte aperto più comodo */
  strada(c: Corpo, x: number, z: number): { x: number; z: number }[] {
    const s = c.z > 0 ? 1 : -1; if (z * s >= -FIUME) return [{ x, z }];
    let b = -1, bd = Infinity; PONTI.forEach((p, i) => { if (this.chiuso(i)) return; const d = ip(Math.max(0, Math.abs(c.x - p.x) - p.l), c.z) + ip(Math.max(0, Math.abs(x - p.x) - p.l), z); if (d < bd) { bd = d; b = i; } });
    if (b < 0) return [{ x, z }]; const p = PONTI[b], px = stringi(c.x, p.x - p.l * 0.6, p.x + p.l * 0.6), R = FIUME + 0.5;
    return c.z * s > R ? [{ x: px, z: R * s }, { x: px, z: -R * s }, { x, z }] : [{ x: px, z: -R * s }, { x, z }];
  }

  comanda(l: Lato, x: number, z: number, subito = false) {
    const e = this.eroe(l);
    if (!e) return false;
    x = stringi(x, -MX + 0.5, MX - 0.5); z = stringi(z, -MZ + 0.5, MZ - 0.5);
    if (Math.abs(z) < FIUME + 0.3 && !this.suPonteAperto(x)) z = (FIUME + 0.4) * (Math.sign(z) || 1);
    for (const c of this.corpi) if (c.genere === 'torre' || c.genere === 'edificio') {
      const M = c.c.mezza ?? 0, ax = stringi(x, c.x - M, c.x + M), d = ip(x - ax, z - c.z) || 0.01, m = c.c.raggio + e.c.raggio + 0.2;
      if (d < m) { x = ax + ((x - ax) / d) * m; z = c.z + ((z - c.z) / d) * m; }
    }
    e.ordine = { x, z, fermo: false };
    if (subito) this.interrompi(e); else if (e.colpo < 0) e.mira = 0;
    return true;
  }
  private suPonteAperto(x: number) { return PONTI.some((p, i) => !this.chiuso(i) && Math.abs(x - p.x) < p.l - 0.2); }

  suprema(l: Lato): boolean {
    const m = this.mani[l], e = this.eroe(l);
    if (!e || m.carica < 100 || e.nasce > 0 || e.gelo > 0 || this.fase === 'finita') return false;
    m.carica = 0;
    let dx = 0, dz = -verso(l);
    if (m.eroe === 'vesper') {
      let b: Corpo | undefined, bd = 14;
      for (const c of this.corpi) if (c.lato !== l) { const d = ip(c.x - e.x, c.z - e.z) - (c.genere === 'torre' ? 1 : 0); if (d < bd) { bd = d; b = c; } }
      if (b) { const d = ip(b.x - e.x, b.z - e.z) || 1; dx = (b.x - e.x) / d; dz = (b.z - e.z) / d; }
    }
    e.dx = dx; e.dz = dz;
    e.stordito = 1.35; e.colpo = -1; e.mira = 0;
    this.eventi.push({ t: 'suprema', id: e.id, eroe: m.eroe, lato: l, x: e.x, z: e.z, dx, dz });
    this.ritardi.push({ t: 1.2, lato: l, che: m.eroe, x: e.x, z: e.z, dx, dz, k: e.k });
    return true;
  }

  /** magie e supreme: quello che succede quando finalmente arrivano */
  private arriva(r: Ritardo) {
    const { lato: l, x, z, k } = r;
    if (r.che === 'bruna') {
      const g = 3.6;
      this.eventi.push({ t: 'martello', x, z, r: g, lato: l });
      this.esplodi(l, x, z, g, 430 * k, 'bruna', true, 0.8, 0, 1.6, 'martello');
      this.crepePonti(x, z, g, 3);
    } else if (r.che === 'vesper') {
      this.falchi.push({ lato: l, x, z, px: x, pz: z, dx: r.dx, dz: r.dz, resta: 24, danno: 340 * k, presi: new Set() });
      this.eventi.push({ t: 'falco', lato: l });
    } else {
      const g = CARTE[r.che].magia!;
      if (g.corre) { this.onde.push({ lato: l, x, z, px: x, pz: z, dz: -verso(l), resta: g.corre, danno: g.danno * k, presi: new Set() }); this.eventi.push({ t: 'onda', lato: l, x, z }); return; }
      this.esplodi(l, x, z, g.raggio, g.danno * k, r.che, true, 0.28, g.gelo);
      if (g.crepe) this.crepePonti(x, z, g.raggio, g.crepe);
    }
  }

  /** una copia indipendente, per provare una mossa senza farla davvero */
  copia(): Partita {
    const o: Partita = Object.assign(Object.create(Partita.prototype), this);
    o.corpi = this.corpi.map((c) => ({ ...c, ordine: c.ordine && { ...c.ordine } }));
    o.perId = new Map(o.corpi.map((c) => [c.id, c]));
    o.proiettili = this.proiettili.map((p) => ({ ...p }));
    o.falchi = this.falchi.map((f) => ({ ...f, presi: new Set(f.presi) }));
    o.onde = this.onde.map((f) => ({ ...f, presi: new Set(f.presi) }));
    o.marea = { ...this.marea };
    o.ponti = this.ponti.map((p) => ({ ...p }));
    o.ritardi = this.ritardi.map((r) => ({ ...r }));
    o.mani = this.mani.map((m) => ({ ...m, mano: [...m.mano], coda: [...m.coda] })) as [Mano, Mano];
    o.eventi = [];
    o.rnd = () => 0.5;
    return o;
  }

  // ---------- danni ----------

  /** vero mentre arriva un colpo tirato da lontano */
  private tiro = false;
  private ferisci(c: Corpo, danno: number, lato: Lato, da: IdFigura | 'falco' | 'martello' | 'fiume', ox = c.x, oz = c.z) {
    if (c.hp <= 0 || this.fase === 'finita') return;
    if (this.tiro && c.c.scudo) danno *= c.c.scudo;
    const d = Math.max(1, Math.round(danno));
    c.hp -= d;
    this.eventi.push({ t: 'colpito', id: c.id, danno: d, da, dx: (c.x - ox) / (ip(c.x - ox, c.z - oz) || 1), dz: (c.z - oz) / (ip(c.x - ox, c.z - oz) || 1) });
    if (c.figura === 'galeone') this.svegliaGaleone(c.lato);
    if (da === this.mani[lato].eroe) this.mani[lato].carica = Math.min(100, this.mani[lato].carica + d * 0.05);
  }
  private svegliaGaleone(l: Lato) {
    const r = this.corpi.find((c) => c.figura === 'galeone' && c.lato === l);
    if (r && !r.sveglia) { r.sveglia = true; r.pausa = 1; this.eventi.push({ t: 'sveglia', id: r.id }); }
  }
  private esplodi(l: Lato, x: number, z: number, r: number, danno: number, da: IdFigura, aria: boolean, suTorri = 1, gelo = 0, stordisce = 0, nome?: 'martello') {
    this.eventi.push({ t: 'impatto', x, z, r, da, lato: l });
    for (const c of this.corpi) {
      if (c.lato === l || c.hp <= 0 || c.nascosto === 2 || (c.c.vola && !aria)) continue;
      if (scarto(x, z, c) > r + c.c.raggio) continue;
      this.ferisci(c, danno * (c.genere === 'torre' ? suTorri : 1), l, nome ?? da, x, z);
      if (gelo) c.gelo = Math.max(c.gelo, gelo);
      if (stordisce && c.genere !== 'torre') { c.stordito = Math.max(c.stordito, stordisce); c.colpo = -1; }
    }
  }

  /** un ponte può crollare solo se un altro è in piedi: si passa sempre da qualche parte */
  crepePonti(x: number, z: number, r: number, crepe: number) {
    PONTI.forEach((p, i) => {
      const ex = Math.max(0, Math.abs(x - p.x) - p.l), ez = Math.max(0, Math.abs(z) - FIUME);
      if (ip(ex, ez) <= r * 0.8) this.crepa(i, crepe);
    });
  }
  private crepa(i: number, n: number) {
    const p = this.ponti[i], regge = PONTI[i].regge;
    if (p.giu > 0) return;
    if (p.forte > 0) { p.forte = Math.max(0, p.forte - n); this.eventi.push({ t: 'crepa', ponte: i }); return; }
    if (this.ponti.every((_, j) => j === i || this.chiuso(j))) { p.crepe = Math.min(regge - 1, p.crepe + n); this.eventi.push({ t: 'crepa', ponte: i }); return; }
    p.crepe += n;
    if (p.crepe < regge) { this.eventi.push({ t: 'crepa', ponte: i }); return; }
    p.crepe = 0; p.giu = PONTE_GIU;
    this.eventi.push({ t: 'crollo', ponte: i });
    this.inAcqua(i, 0.4, 1);
  }
  /** chi è su questo ponte finisce in acqua */
  private inAcqua(i: number, male: number, fradicio: number) {
    for (const c of this.corpi) {
      if (c.c.vola || c.c.salta || c.c.scava || c.genere === 'torre' || c.genere === 'edificio' || Math.abs(c.z) >= FIUME || Math.abs(c.x - PONTI[i].x) > PONTI[i].l + 0.3) continue;
      // chi era sopra cade in acqua e risale fradicio dalla sua parte
      if (male) this.ferisci(c, c.hpMax * male, c.lato === 0 ? 1 : 0, 'fiume');
      c.z = (FIUME + 0.25) * verso(c.lato); c.riva = verso(c.lato); c.ponte = -1;
      c.stordito = Math.max(c.stordito, fradicio); c.colpo = -1;
    }
  }
  /** la marea sale e scende da sola: il ponte grande resta sempre fuori dall'acqua */
  private giraMarea(dt: number) {
    const m = this.marea; m.t -= dt;
    if (!m.alta && !m.detto && m.t <= MAREA.avviso) { m.detto = true; this.eventi.push({ t: 'marea', fase: 'avviso' }); }
    if (m.t > 0) return;
    m.alta = !m.alta; m.detto = false; m.t = m.alta ? MAREA.dura : MAREA.ogni - MAREA.dura;
    this.eventi.push({ t: 'marea', fase: m.alta ? 'alta' : 'bassa' });
    if (!m.alta) return;
    const g = this.ponti[1]; if (g.giu > 0) { g.giu = 0; g.crepe = 0; this.eventi.push({ t: 'riparato', ponte: 1 }); }
    for (const i of [0, 2]) this.inAcqua(i, 0, 0.8);
  }

  // ---------- passo ----------

  passo(dt = PASSO) {
    if (this.fase === 'finita') return;
    this.t += dt;
    for (const r of this.ritardi) r.t -= dt;
    const pronti = this.ritardi.filter((r) => r.t <= 0);
    if (pronti.length) { this.ritardi = this.ritardi.filter((r) => r.t > 0); pronti.forEach((r) => this.arriva(r)); }
    if (!this.doppia && this.t >= DURATA - 60) { this.doppia = true; this.eventi.push({ t: 'doppia' }); }
    for (const m of this.mani) {
      m.energia = Math.min(ENERGIA_MAX, m.energia + (dt / RICARICA) * (this.doppia ? 2 : 1));
      if (m.ritorno > 0 && (m.ritorno -= dt) <= 0) this.chiamaEroe(m.lato, 0.9);
      if (this.eroe(m.lato)) m.carica = Math.min(100, m.carica + dt * 1.3);
    }
    this.ponti.forEach((p, i) => { if (p.giu > 0 && (p.giu -= dt) <= 0) { p.giu = 0; p.crepe = 0; this.eventi.push({ t: 'riparato', ponte: i }); } });

    if (this.campo === 'marea') this.giraMarea(dt);

    for (const c of [...this.corpi]) this.vivi(c, dt);
    this.separa();
    this.muoviProiettili(dt);
    this.muoviFalchi(dt);
    this.muoviOnde(dt);
    this.raccogliMorti();
    this.controllaFine();
  }

  private bordo(a: Corpo, b: Corpo) { return ip(Math.max(0, Math.abs(a.x - b.x) - (a.c.mezza ?? 0) - (b.c.mezza ?? 0)), a.z - b.z) - a.c.raggio - b.c.raggio; }
  private puoColpire(a: Corpo, b: Corpo) {
    if (b.lato === a.lato || b.hp <= 0 || b.nascosto) return false;
    if (a.c.bersagli === 'edifici') return b.genere === 'torre' || b.genere === 'edificio';
    return a.c.bersagli === 'tutti' || !b.c.vola;
  }

  private cercaMira(c: Corpo): Corpo | undefined {
    const fermo = c.c.velocita === 0;
    let vista = fermo ? c.c.gittata : Math.max(5.5, c.c.gittata + 0.5);
    if (c.c.bersagli === 'edifici') vista = 99;
    let m: Corpo | undefined, md = Infinity, torre: Corpo | undefined, td = Infinity;
    for (const b of this.corpi) {
      if (!this.puoColpire(c, b)) continue;
      const d = this.bordo(c, b);
      if (c.genere === 'eroe') {
        // l'eroe non insegue: difende il punto che gli hai indicato
        const o = c.ordine!, lim = Math.max(3.4, c.c.gittata + 0.4);
        if (ip(b.x - o.x, b.z - o.z) - b.c.raggio > lim) continue;
        if (d < md) { md = d; m = b; }
        continue;
      }
      if (d < vista && d < md) { md = d; m = b; }
      if ((b.genere === 'torre' || b.genere === 'edificio') && d < td) { td = d; torre = b; }
    }
    return m ?? (fermo || c.genere === 'eroe' ? undefined : torre);
  }

  private vivi(c: Corpo, dt: number) {
    c.px = c.x; c.pz = c.z; c.muove = false;
    if (c.hp <= 0) return;
    c.eta += dt;
    if (c.nasce > 0) { c.nasce -= dt; return; }
    const carta = c.genere === 'edificio' ? CARTE[c.figura as IdCarta] : undefined;
    if (carta?.durata) {
      c.hp -= (c.hpMax / carta.durata) * dt;
      if (c.hp <= 0) return;
    }
    if (c.gelo > 0) { c.gelo -= dt; return; }
    if (carta?.genera && (c.prossimo -= dt) <= 0) {
      c.prossimo = carta.genera.ogni;
      for (let j = 0; j < carta.genera.quanti; j++) {
        const g = CARTE[carta.genera.id];
        const o = this.metti(g.id, 'truppa', g.corpo!, c.lato, c.x + (j ? 0.6 : -0.6), c.z - verso(c.lato) * 1.3, c.k, 0.5);
        this.eventi.push({ t: 'schiera', id: o.id });
      }
    }
    if (c.stordito > 0) { c.stordito -= dt; return; }
    if (c.ritmo > 0) c.ritmo -= dt;
    const fretta = c.ritmo > 0 ? RITMO : 1;
    if (carta?.ritmo) for (const b of this.corpi) if (b.lato === c.lato && b.c.velocita && ip(b.x - c.x, b.z - c.z) < carta.ritmo) b.ritmo = 0.4;
    if (c.pausa > 0) c.pausa -= dt * fretta;
    if (c.c.cura) { this.assisti(c, c.c.cura, dt); return; }
    if (c.c.ripara && c.cantiere !== -1 && this.cantiere(c, dt)) return;
    if (!c.c.danno || !c.sveglia) return;

    let mira = c.mira ? this.perId.get(c.mira) : undefined;
    if (mira && (mira.hp <= 0 || !this.puoColpire(c, mira))) { mira = undefined; c.mira = 0; if (c.colpo >= 0) { c.colpo = -1; c.pausa = Math.min(c.pausa, 0.25); } }

    // gesto già partito: il colpo arriva alla fine
    if (c.colpo >= 0 && mira) {
      c.dx = mira.x - c.x; c.dz = mira.z - c.z;
      if ((c.colpo -= dt * fretta) <= 0) { c.colpo = -1; this.colpisci(c, mira); }
      return;
    }
    const o = c.ordine;
    if (o?.chi) {
      const b = this.perId.get(o.chi);
      if (b && b.hp > 0) { o.x = b.x; o.z = b.z; o.fermo = true; c.mira = b.id; mira = b; c.cerca = 0.3; }
      else { o.chi = 0; o.x = c.x; o.z = c.z; o.fermo = true; mira = undefined; c.mira = 0; }
    }
    if (o && !o.fermo) {
      if (ip(o.x - c.x, o.z - c.z) < 0.25) o.fermo = true;
      else { this.vai(c, o.x, o.z, dt); return; }
    }
    c.cerca -= dt;
    if (!mira || c.cerca <= 0) {
      const tieni = mira && this.bordo(c, mira) <= c.c.gittata;
      if (!tieni) { mira = this.cercaMira(c); c.mira = mira?.id ?? 0; }
      c.cerca = 0.3;
    }
    if (mira) {
      if (this.bordo(c, mira) <= c.c.gittata) {
        c.dx = mira.x - c.x; c.dz = mira.z - c.z;
        if (c.nascosto) { const sotto = c.nascosto === 2; c.nascosto = 0; c.pausa = Math.max(c.pausa, sotto ? 0.55 : 0); this.eventi.push({ t: sotto ? 'emerge' : 'svelato', id: c.id }); }
        if (c.pausa <= 0) { c.pausa = c.c.cadenza; c.colpo = c.c.gesto; this.eventi.push({ t: 'gesto', id: c.id, mira: mira.id }); }
      } else if (c.c.velocita) {
        if (c.c.scava && !c.nascosto) { c.nascosto = 2; this.eventi.push({ t: 'scava', id: c.id }); }
        this.vai(c, this.asse(c.x, mira), mira.z, dt);
      }
      else c.mira = 0;
    } else if (o && ip(o.x - c.x, o.z - c.z) > 0.7) o.fermo = false;
  }

  /** la medusa sta con chi ne ha più bisogno e ogni tanto cura tutti quelli attorno */
  private assisti(c: Corpo, q: NonNullable<Combattente['cura']>, dt: number) {
    let b: Corpo | undefined, bd = Infinity;
    for (const o of this.corpi) {
      if (o.lato !== c.lato || o.id === c.id || o.c.cura || o.nascosto === 2 || (o.genere !== 'truppa' && o.genere !== 'eroe')) continue;
      const d = ip(o.x - c.x, o.z - c.z) + (o.hp / o.hpMax) * 6 + (o.genere === 'eroe' ? 2 : 0); if (d < bd) { bd = d; b = o; }
    }
    const tx = b ? b.x : c.x, tz = b ? b.z + verso(c.lato) * 1.1 : 6 * verso(c.lato), d = ip(tx - c.x, tz - c.z);
    if (d > 0.7) this.vai(c, tx, tz, dt); else if (b) { c.dx = b.x - c.x; c.dz = b.z - c.z; }
    if (c.pausa > 0) return;
    const chi = this.corpi.filter((o) => o.lato === c.lato && o.id !== c.id && o.nascosto !== 2 && (o.genere === 'truppa' || o.genere === 'eroe') && o.hp > 0 && o.hp < o.hpMax && ip(o.x - c.x, o.z - c.z) < q.raggio + o.c.raggio);
    if (!chi.length) return;
    c.pausa = q.ogni; for (const o of chi) o.hp = Math.min(o.hpMax, o.hp + Math.round(q.quanto * c.k));
    this.eventi.push({ t: 'cura', id: c.id, chi: chi.map((o) => o.id) });
  }
  /** il castoro va al ponte messo peggio, lo ripara e lo rinforza; poi torna a fare il soldato */
  private cantiere(c: Corpo, dt: number) {
    if (c.cantiere === -2) {
      let b = -1, bv = -Infinity; PONTI.forEach((p, i) => { const q = this.ponti[i], v = (q.giu > 1 ? 30 : 0) + (q.crepe / PONTI[i].regge) * 12 - q.forte * 4 - ip(p.x - c.x, c.z) - (this.marea.alta && i !== 1 ? 20 : 0); if (v > bv) { bv = v; b = i; } });
      c.cantiere = b;
    }
    const i = c.cantiere, q = this.ponti[i], s = c.z > 0 ? 1 : -1, tx = PONTI[i].x, tz = s * (FIUME + 0.55);
    if (c.lavora > 0) {
      c.dx = 0; c.dz = -s;
      if ((c.lavora -= dt) <= 0) { if (q.giu > 0) { q.giu = 0; this.eventi.push({ t: 'riparato', ponte: i }); } q.crepe = 0; q.forte = 4; c.cantiere = -1; c.lavora = 0; this.eventi.push({ t: 'rinforzo', ponte: i, lato: c.lato }); }
      return true;
    }
    if (ip(tx - c.x, tz - c.z) < 0.45) { q.giu = Math.min(q.giu, 2.6); c.lavora = Math.max(1.3, q.giu); this.eventi.push({ t: 'lavora', id: c.id, ponte: i }); return true; }
    this.vai(c, tx, tz, dt); return true;
  }

  /** il punto dell'asse di un corpo più vicino a una x */
  private asse(x: number, m: Corpo) { const M = m.c.mezza ?? 0; return stringi(x, m.x - M, m.x + M); }

  private colpisci(c: Corpo, m: Corpo) {
    const danno = c.c.danno * c.k, mx = this.asse(c.x, m);
    if (c.c.proiettile) {
      const d = ip(mx - c.x, m.z - c.z);
      const p: Proiettile = { id: this.n++, lato: c.lato, da: c.figura, mira: m.id, x: c.x, z: c.z, px: c.x, pz: c.z, tx: mx, tz: m.z, v: c.c.proiettile, danno, area: c.c.area ?? 0, crepe: c.c.crepe ?? 0, lungo: Math.max(0.5, d), fatto: 0, alto: c.genere === 'torre', padrone: c.id, inVolo: true };
      this.proiettili.push(p);
      this.eventi.push({ t: 'spara', p: p.id, id: c.id });
    } else if (c.c.area) this.esplodi(c.lato, mx, m.z, c.c.area, danno, c.figura, false);
    else {
      // il colpo si vede dove i due corpi si toccano, non al centro del bersaglio
      const d = ip(mx - c.x, m.z - c.z) || 1, r = m.c.raggio * 0.75;
      this.eventi.push({ t: 'impatto', x: mx - ((mx - c.x) / d) * r, z: m.z - ((m.z - c.z) / d) * r, r: 0, da: c.figura, lato: c.lato, id: m.id }); this.ferisci(m, danno, c.lato, c.figura, c.x, c.z);
    }
  }

  /** un passo verso un punto, passando dal ponte giusto se c'è il fiume in mezzo */
  private vai(c: Corpo, tx: number, tz: number, dt: number) {
    if (!c.c.vola && !c.c.salta && !c.c.scava) {
      const R = FIUME;
      const zona = c.z > R ? 1 : c.z < -R ? -1 : 0, tzona = tz > R ? 1 : tz < -R ? -1 : 0;
      if (zona !== 0 && tzona !== zona) {
        let b = 0, bd = Infinity;
        PONTI.forEach((p, i) => {
          if (this.chiuso(i)) return;
          const d = ip(Math.max(0, Math.abs(c.x - p.x) - p.l), c.z - zona * R) + ip(Math.max(0, Math.abs(tx - p.x) - p.l), tz + zona * R);
          if (d < bd) { bd = d; b = i; }
        });
        const p = PONTI[b].x, lim = PONTI[b].l - c.c.raggio * 0.8, px = stringi(c.x, p - lim, p + lim);
        if (Math.abs(c.x - p) <= lim + 0.05 && Math.abs(c.z) < R + 0.8) { tx = px; tz = -zona * (R + 0.8); }
        else { tx = px; tz = zona * (R + 0.45); }
      } else if (zona === 0 && tzona !== 0) { const v = PONTI[vicino(c.x)], p = v.x, lim = v.l - c.c.raggio * 0.8; tx = stringi(tx, p - lim, p + lim); tz = tzona * (R + 0.8); }
    }
    let dx = tx - c.x, dz = tz - c.z;
    const d = ip(dx, dz);
    if (d < 0.01) return;
    dx /= d; dz /= d;
    // gira attorno a torri ed edifici invece di sbatterci contro
    if (!c.c.vola && c.nascosto !== 2) for (const o of this.corpi) {
      if ((o.genere !== 'torre' && o.genere !== 'edificio') || o.id === c.mira) continue;
      const ox = o.x - c.x, oz = o.z - c.z, av = ox * dx + oz * dz, M = o.c.mezza ?? 0, r = o.c.raggio + c.c.raggio + 0.15, m = r + M * Math.abs(dz);
      if (av <= 0 || av > r + M * Math.abs(dx) + 1 || av > d) continue;
      const lat = ox * dz - oz * dx;
      if (Math.abs(lat) < m) { const s = lat >= 0 ? -1 : 1, f = (1 - Math.abs(lat) / m) * 1.3 + 0.2; const nx = dx + dz * s * f, nz = dz - dx * s * f, n = ip(nx, nz); dx = nx / n; dz = nz / n; }
    }
    const v = Math.min(c.c.velocita * (c.ritmo > 0 ? RITMO : 1) * dt, d);
    c.x += dx * v; c.z += dz * v;
    c.dx = dx; c.dz = dz; c.muove = true;
    this.confini(c);
  }

  private confini(c: Corpo) {
    c.x = stringi(c.x, -MX + 0.3, MX - 0.3); c.z = stringi(c.z, -MZ + 0.3, MZ - 0.3);
    if (c.c.vola || c.c.salta || c.c.scava || c.genere === 'torre' || c.genere === 'edificio') return;
    const R = FIUME;
    if (Math.abs(c.z) >= R) {
      const r = Math.sign(c.z);
      if (c.ponte >= 0) {
        const b = c.ponte;
        c.ponte = -1;
        if (r !== c.riva && c.c.sfondaPonte) { c.riva = r; this.crepa(b, 9); }
      }
      c.riva = r;
      return;
    }
    const i = vicino(c.x), P = PONTI[i], lim = P.l - c.c.raggio * 0.5;
    if (c.ponte < 0 && (this.chiuso(i) || Math.abs(c.x - P.x) > lim + 0.05)) { c.z = c.riva * R; return; }
    c.ponte = i;
    c.x = stringi(c.x, P.x - lim, P.x + lim);
  }

  private separa() {
    const v = this.corpi;
    for (let i = 0; i < v.length; i++) for (let j = i + 1; j < v.length; j++) {
      const a = v[i], b = v[j];
      if (a.hp <= 0 || b.hp <= 0 || a.nascosto === 2 || b.nascosto === 2 || !!a.c.vola !== !!b.c.vola) continue;
      const m = a.c.raggio + b.c.raggio;
      const M = (a.c.mezza ?? 0) + (b.c.mezza ?? 0);
      let dx = b.x - a.x, dz = b.z - a.z;
      if (M) dx -= stringi(dx, -M, M);
      if (Math.abs(dx) > m || Math.abs(dz) > m) continue;
      let d = ip(dx, dz);
      if (d >= m) continue;
      if (d < 0.001) { dx = 0.01 * (a.id % 2 ? 1 : -1); dz = 0.01; d = 0.014; }
      const fa = a.c.velocita === 0, fb = b.c.velocita === 0;
      if (fa && fb) continue;
      const s = (m - d) * (fa || fb ? 1 : 0.35), qa = fa ? 0 : fb ? 1 : b.c.massa / (a.c.massa + b.c.massa);
      a.x -= (dx / d) * s * qa; a.z -= (dz / d) * s * qa;
      b.x += (dx / d) * s * (1 - qa); b.z += (dz / d) * s * (1 - qa);
      if (!fa) this.confini(a);
      if (!fb) this.confini(b);
    }
  }

  private muoviProiettili(dt: number) {
    for (const p of this.proiettili) {
      p.px = p.x; p.pz = p.z;
      const m = this.perId.get(p.mira);
      if (m && m.hp > 0) { p.tx = this.asse(p.x, m); p.tz = m.z; }
      const dx = p.tx - p.x, dz = p.tz - p.z, d = ip(dx, dz), v = p.v * dt;
      p.fatto += v;
      if (d > v + (m?.c.raggio ?? 0) * 0.5) { p.x += (dx / d) * v; p.z += (dz / d) * v; continue; }
      p.x = p.tx; p.z = p.tz; p.inVolo = false; this.tiro = true;
      if (p.area) { this.esplodi(p.lato, p.x, p.z, p.area, p.danno, p.da, p.da !== 'bombardiere' && p.da !== 'zattera'); if (p.crepe) this.crepePonti(p.x, p.z, p.area * 0.6, p.crepe); }
      else if (m && m.hp > 0) { this.eventi.push({ t: 'impatto', x: p.x, z: p.z, r: 0, da: p.da, lato: p.lato, id: m.id }); this.ferisci(m, p.danno, p.lato, p.da, p.px, p.pz); }
      this.tiro = false;
    }
    this.proiettili = this.proiettili.filter((p) => p.inVolo);
  }

  private muoviFalchi(dt: number) {
    for (const f of this.falchi) {
      f.px = f.x; f.pz = f.z;
      const v = 15 * dt;
      f.x += f.dx * v; f.z += f.dz * v; f.resta -= v;
      for (const c of this.corpi) {
        if (c.lato === f.lato || c.hp <= 0 || c.nascosto === 2 || f.presi.has(c.id) || scarto(f.x, f.z, c) > 1.9 + c.c.raggio) continue;
        f.presi.add(c.id);
        this.ferisci(c, f.danno * (c.genere === 'torre' ? 0.6 : 1), f.lato, 'falco', f.x - f.dx, f.z - f.dz);
        if (c.genere !== 'torre') c.stordito = Math.max(c.stordito, 0.5);
      }
    }
    this.falchi = this.falchi.filter((f) => f.resta > 0);
  }

  private muoviOnde(dt: number) {
    for (const o of this.onde) {
      o.px = o.x; o.pz = o.z; const v = Math.min(ONDA_V * dt, o.resta); o.z += o.dz * v; o.resta -= v;
      for (const c of this.corpi) {
        if (c.lato === o.lato || c.hp <= 0 || c.c.vola || c.nascosto === 2 || Math.abs(c.x - o.x) - (c.c.mezza ?? 0) > ONDA_L + c.c.raggio * 0.5 || Math.abs(c.z - o.z) > 0.7 + c.c.raggio) continue;
        const fisso = c.c.velocita === 0;
        if (!o.presi.has(c.id)) { o.presi.add(c.id); this.ferisci(c, o.danno * (c.genere === 'torre' ? 0.28 : 1), o.lato, 'onda', c.x, c.z - o.dz); if (!fisso) { c.stordito = Math.max(c.stordito, 0.4); c.colpo = -1; } }
        if (!fisso) { c.z += o.dz * v * Math.min(1, 6 / c.c.massa); c.stordito = Math.max(c.stordito, 0.15); this.confini(c); }
      }
    }
    this.onde = this.onde.filter((o) => o.resta > 0);
  }

  private raccogliMorti() {
    let ancora = true;
    while (ancora) {
      ancora = false;
      for (const c of this.corpi) {
        if (c.hp > 0) continue;
        ancora = true;
        this.corpi = this.corpi.filter((o) => o !== c);
        this.perId.delete(c.id);
        this.eventi.push({ t: 'morto', id: c.id, c });
        const altro = (1 - c.lato) as Lato;
        if (c.c.morte) this.esplodi(c.lato, c.x, c.z, c.c.morte.raggio, c.c.morte.danno * c.k, c.figura, true);
        if (c.genere === 'eroe') { this.mani[c.lato].eroeId = 0; this.mani[c.lato].ritorno = RITORNO_EROE; }
        if (c.genere === 'torre') {
          const galeone = c.figura === 'galeone';
          this.mani[altro].corone = galeone ? N_TORRI : this.mani[altro].corone + 1;
          if (!galeone) this.svegliaGaleone(c.lato);
          this.eventi.push({ t: 'torre', id: c.id, lato: c.lato, galeone });
        }
        break;
      }
    }
  }

  private controllaFine() {
    const [a, b] = this.mani, d = Math.sign(a.corone - b.corone) as -1 | 0 | 1;
    const navi = this.corpi.filter((c) => c.figura === 'galeone').length;
    if (navi < 2) return this.chiudi(d);
    if (this.fase === 'normale' && this.t >= DURATA) {
      if (d) return this.chiudi(d);
      this.fase = 'supplementari'; this.eventi.push({ t: 'supplementari' });
    } else if (this.fase === 'supplementari') {
      if (d) return this.chiudi(d);
      if (this.t >= DURATA + SUPPLEMENTARI) {
        // spareggio: perde chi ha la torre messa peggio
        const peggio = (l: Lato) => Math.min(...this.corpi.filter((c) => c.genere === 'torre' && c.lato === l).map((c) => c.hp / c.hpMax));
        const pa = peggio(0), pb = peggio(1);
        this.chiudi(Math.abs(pa - pb) < 0.005 ? 0 : pa > pb ? 1 : -1);
      }
    }
  }
  private chiudi(e: -1 | 0 | 1) { this.fase = 'finita'; this.esito = e; this.eventi.push({ t: 'fine', esito: e }); }

  // ---------- per giocare in due ----------

  /** numero che riassume la partita: se sui due telefoni è diverso, qualcosa si è scollato */
  impronta() {
    let h = 7; const m = (v: number) => { h = Math.imul(h ^ Math.round(v * 1000), 16777619) >>> 0; };
    for (const c of this.corpi) { m(c.id); m(c.x); m(c.z); m(c.hp); } for (const p of this.ponti) { m(p.giu); m(p.crepe); } for (const q of this.mani) { m(q.energia); m(q.carica); }
    return h;
  }
  /** tutta la partita in un testo, e il contrario */
  fotografa(): string {
    const f = (v: { presi: Set<number> }[]) => v.map((o) => ({ ...o, presi: [...o.presi] }));
    return JSON.stringify({ t: this.t, n: this.n, fase: this.fase, esito: this.esito, doppia: this.doppia, campo: this.campo, marea: this.marea, ponti: this.ponti, mani: this.mani, proiettili: this.proiettili, ritardi: this.ritardi, falchi: f(this.falchi), onde: f(this.onde), corpi: this.corpi.map((c) => ({ ...c, c: undefined })) });
  }
  riprendi(testo: string) {
    const d = JSON.parse(testo) as Record<string, unknown> & { corpi: Corpo[]; falchi: { presi: number[] }[]; onde: { presi: number[] }[] };
    for (const c of d.corpi) c.c = c.genere === 'eroe' ? EROI[c.figura as IdEroe].corpo : c.genere === 'torre' ? TORRI[c.figura as IdTorre] : CARTE[c.figura as IdCarta].corpo!;
    for (const o of [...d.falchi, ...d.onde]) (o as unknown as { presi: Set<number> }).presi = new Set(o.presi);
    Object.assign(this, d); this.perId = new Map(this.corpi.map((c) => [c.id, c]));
  }
}
