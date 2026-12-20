// Botteghe del villaggio, mercanti erranti e casa del giocatore.
// Solo dati e regole (niente grafica): cosa si vende, a che prezzo e cosa succede comprando.
import { markNewSkin } from './skins';
import { CATEGORY_BY_ID, HEROES, heroById, MAX_LEVEL, TECHNIQUES, TECH_CAT } from './heroes';
import { PACKS } from './packs';
import type { Profile } from './save';
import { ARMI, ARMA_BY_ID } from './weapons';
import { MAX_POTIONS } from './combat';
import type { RegionId } from './overworld';
import type { Rarity } from './heroes';
import { UNIQUE_BY_ID, uniquesOf } from './uniques';
import { SEASON_FOODS, seasonAt } from './calendar';
import { buyPetOffer, petOffers } from './pets';
import { ITEMS, ITEM_BY_ID, addItem, countItem, effectLines, roomFor, type ItemKind } from './items';

/** Oggetti della bisaccia in vendita: la bottega li offre a prezzo pieno, uno alla volta. */
function itemOffers(out: Offer[], p: Profile, kinds: ItemKind[], maxRarity: number) {
  for (const it of ITEMS) {
    if (it.id === 'pozione' || it.raw || it.cooked || it.festa || !kinds.includes(it.kind) || it.rarity > maxRarity) continue;
    const have = countItem(p.inv, it.id);
    out.push({
      id: `item:${it.id}`,
      name: it.name,
      desc: `${effectLines(it).join(' · ')}${have ? ` · ne hai ${have}` : ''}`,
      price: it.price,
      tag: it.kind,
      locked: roomFor(p.inv, it.id) <= 0 ? 'bisaccia piena' : undefined,
    });
  }
}

export type ShopId = 'serraglio' | 'fabbro' | 'erboristeria' | 'emporio' | 'sarto' | 'taverna' | 'maestro' | 'galleria' | 'ramingo' | 'melusina' | 'collezionista' | 'cinerino';

export interface ShopDef {
  id: ShopId;
  name: string;
  /** NPC che sta al banco */
  keeper: string;
  intro: string;
  /** colore dell'insegna */
  color: string;
}

export const SHOPS: Record<ShopId, ShopDef> = {
  fabbro: { id: 'fabbro', name: 'Bottega del fabbro', keeper: 'fabbro', intro: 'Ferro buono, prezzi onesti. Più o meno.', color: '#ff9a3c' },
  erboristeria: { id: 'erboristeria', name: 'Erboristeria', keeper: 'mirta', intro: 'Pozioni fresche di giornata. Quella verde non annusarla.', color: '#7dff9a' },
  emporio: { id: 'emporio', name: 'Emporio di Rocco', keeper: 'rocco', intro: 'Di tutto, per tutti, a un prezzo per ognuno.', color: '#ffd166' },
  sarto: { id: 'sarto', name: 'Sartoria Ginevra', keeper: 'ginevra', intro: 'Un eroe si riconosce dal mantello. Il resto è chiacchiera.', color: '#e0779f' },
  maestro: { id: 'maestro', name: 'Scuola d’armi', keeper: 'corrado', intro: 'Ogni eroe ha un colpo che è solo suo. Fammi vedere chi hai in campo e te lo insegno.', color: '#ff6b6b' },
  galleria: { id: 'galleria', name: 'Galleria dei Ritratti', keeper: 'aurelio', intro: 'Ogni eroe, ogni veste: li ho dipinti tutti. Guarda pure, guardare è gratis.', color: '#7fd6ff' },
  taverna: { id: 'taverna', name: 'Locanda del Focolare', keeper: 'fabio', intro: 'Benvenuto alla Locanda del Focolare! Da mangiare, da bere e un posto caldo vicino al camino.', color: '#c9a227' },
  ramingo: { id: 'ramingo', name: 'Carro del Ramingo', keeper: 'ramingo', intro: 'Ho imparato a combattere in dieci regni. Uno di quei trucchi può essere tuo.', color: '#9fffb0' },
  melusina: { id: 'melusina', name: 'Capanna di Melusina', keeper: 'melusina', intro: 'La palude dà e la palude prende. Io prendo solo monete.', color: '#7fd34e' },
  collezionista: { id: 'collezionista', name: 'Banco del Collezionista', keeper: 'collezionista', intro: 'Raccolgo anime. Le vendo anche, se il prezzo è giusto.', color: '#b98cff' },
  cinerino: { id: 'cinerino', name: 'Fucina di Cinerino', keeper: 'cinerino', intro: 'Ho rubato il fuoco ai picchi. Te ne vendo un po’.', color: '#ff5a1a' },
  serraglio: { id: 'serraglio', name: 'Serraglio di Ottavia', keeper: 'serraglista', intro: 'Ogni bestia ha un carattere. Scegli quella che ti somiglia, o quella che ti salverà la pelle.', color: '#e8b04a' },
};

/** Cosa c'è in un edificio del villaggio: una bottega, la casa del giocatore, il falegname o il municipio. */
export type HouseShop = ShopId | 'casa' | 'falegname' | 'municipio';

/** Nome e colore dell'insegna di un edificio del villaggio. */
export function houseShopInfo(s: HouseShop): { name: string; color: string } {
  if (s === 'casa') return { name: 'Casa tua', color: '#9fe7ff' };
  if (s === 'falegname') return { name: 'Bottega del falegname', color: '#e0b878' };
  if (s === 'municipio') return { name: 'Municipio', color: '#f0d8a8' };
  return SHOPS[s];
}

/** Mercanti erranti: dove stanno e la tecnica unica che vendono. */
export const MERCHANTS: { shop: ShopId; region: RegionId; tech: string; price: number }[] = [
  { shop: 'ramingo', region: 'bosco', tech: 'corona-lame', price: 900 },
  { shop: 'melusina', region: 'palude', tech: 'abbraccio-palude', price: 1200 },
  { shop: 'collezionista', region: 'cimitero', tech: 'mietitura', price: 1500 },
  { shop: 'cinerino', region: 'cenere', tech: 'sentiero-lava', price: 1500 },
];

export const MERCHANT_TECHS = new Set(MERCHANTS.map((m) => m.tech));

export const SKIN_PRICE: Record<Rarity, number> = { comune: 150, rara: 320, epica: 650, leggendaria: 1300 };
export const POTION_PRICE = 45;
export const MEAL_PRICE = 25;

/** Stato fuori dal profilo che le botteghe possono cambiare (la partita in corso). */
export interface ShopCtx {
  potions: number;
  /** l'eroe in campo: la Scuola d'armi insegna le sue tecniche */
  hero?: string;
}

export interface Offer {
  id: string;
  name: string;
  desc: string;
  price: number;
  /** etichetta a sinistra (rarità, tipo) */
  tag: string;
  /** già posseduto: si mostra ma non si compra */
  owned?: boolean;
  /** motivo per cui non si può ancora comprare */
  locked?: string;
}

export interface Bought {
  msg: string;
  potions?: number;
  weapon?: string;
  heal?: boolean;
  tech?: string;
  /** l'eroe allenato è salito di livello: la squadra va ricalcolata */
  level?: string;
  /** compagni animali: il compagno nel mondo va rifatto */
  pet?: boolean;
}

/** Allenamento alla Scuola d'armi: un livello in più per l'eroe in campo, senza buste. */
export function trainPrice(level: number) {
  return 150 * level * level + 100;
}
export const trainFame = (level: number) => Math.max(0, 2 * level - 2);

function scrollPrice(p: Profile) {
  return 500 + 300 * (p.shop?.pergamene ?? 0);
}

export function stock(shop: ShopId, p: Profile, ctx: ShopCtx): Offer[] {
  const out: Offer[] = [];
  switch (shop) {
    case 'serraglio':
      out.push(...petOffers(p));
      break;
    case 'fabbro':
      for (const a of ARMI) {
        if (a.from.kind !== 'negozio') continue;
        out.push({
          id: a.id,
          name: a.name,
          desc: a.lore,
          price: a.from.price,
          tag: `${a.rarity} · ${a.cls === 'mischia' ? 'mischia' : a.cls === 'freccia' ? 'tiro' : 'magia'}`,
          owned: p.armi.includes(a.id),
          locked: p.fame < a.from.fame ? `serve Fama ${a.from.fame}` : undefined,
        });
      }
      // arnesi da lanciare in battaglia
      itemOffers(out, p, ['arnese'], 1);
      break;
    case 'erboristeria': {
      const missing = MAX_POTIONS - ctx.potions;
      out.push({ id: 'pozione', name: 'Pozione curativa', desc: `Cura la squadra in battaglia. Ne hai ${ctx.potions}/${MAX_POTIONS}.`, price: POTION_PRICE, tag: 'pozione', locked: missing <= 0 ? 'bisaccia piena' : undefined });
      if (missing > 1) out.push({ id: 'bisaccia', name: 'Riempi la bisaccia', desc: `${missing} pozioni con lo sconto della casa.`, price: Math.round(POTION_PRICE * missing * 0.8), tag: 'pozioni' });
      itemOffers(out, p, ['pozione'], p.fame >= 8 ? 3 : 2);
      break;
    }
    case 'emporio':
      out.push({ id: 'busta-bronzo', name: PACKS.bronzo.name, desc: 'Si apre al campo base: eroi e skin.', price: PACKS.bronzo.price, tag: 'busta' });
      out.push({ id: 'busta-argento', name: PACKS.argento.name, desc: 'Si apre al campo base: più probabilità di eroi rari.', price: PACKS.argento.price, tag: 'busta' });
      out.push({ id: 'pergamena', name: 'Pergamena del sapere', desc: 'Un punto abilità da spendere nel Grimorio. Ogni pergamena costa di più.', price: scrollPrice(p), tag: 'punto abilità' });
      break;
    case 'sarto':
      for (const [hid, o] of Object.entries(p.heroes)) {
        const def = HEROES.find((x) => x.id === hid);
        if (!def) continue;
        for (const sk of def.skins) {
          if (sk.id === 'base' || o.skins.includes(sk.id)) continue;
          out.push({ id: `${hid}:${sk.id}`, name: `${sk.name}`, desc: `Skin di ${def.name}.`, price: SKIN_PRICE[sk.rarity], tag: sk.rarity });
        }
      }
      out.sort((a, b) => a.price - b.price);
      break;
    case 'maestro': {
      const hid = ctx.hero;
      if (!hid) break;
      const name = heroById(hid).name;
      const own = p.heroes[hid];
      if (own) {
        const L = own.level;
        const max = L >= MAX_LEVEL;
        out.push({
          id: 'allenamento',
          name: max ? `${name} è al massimo` : `Allenamento: ${name} al livello ${L + 1}`,
          desc: max ? 'Non c’è più niente che possa insegnarle. O insegnargli.' : `Corrado fa sudare ${name} fino al tramonto: vita e attacco salgono come con un livello da busta.`,
          price: max ? 0 : trainPrice(L),
          tag: `livello ${L} → ${max ? L : L + 1}`,
          owned: max,
          locked: !max && p.fame < trainFame(L) ? `serve fama ${trainFame(L)}` : undefined,
        });
      }
      for (const u of uniquesOf(hid)) {
        const owned = p.grimoire.includes(u.id);
        out.push({
          id: u.id,
          name: u.name,
          desc: `${u.desc} Ricarica ${u.cost} s.`,
          price: u.price,
          tag: `unica di ${name}`,
          owned,
          locked: !owned && p.fame < u.fame ? `serve fama ${u.fame}` : undefined,
        });
      }
      break;
    }
    case 'taverna':
      out.push({ id: 'pasto', name: 'Pasto caldo', desc: 'Zuppa, pane nero e un boccale: la squadra torna in piena salute.', price: MEAL_PRICE, tag: 'cura' });
      out.push({ id: 'dicerie', name: 'Ascolta le dicerie', desc: 'Fabio sa dove si trovano i mercanti erranti.', price: 0, tag: 'notizie' });
      itemOffers(out, p, ['cibo', 'bevanda'], 2);
      // il piatto della stagione
      for (const id of SEASON_FOODS[seasonAt(p.tempo ?? 0)]) {
        const it = ITEM_BY_ID[id];
        if (it) out.push({ id: `item:${id}`, name: it.name, desc: `${effectLines(it).join(' · ')} · solo in questa stagione`, price: it.price, tag: 'stagione', locked: roomFor(p.inv, id) <= 0 ? 'bisaccia piena' : undefined });
      }
      break;
    default: {
      const m = MERCHANTS.find((x) => x.shop === shop);
      if (m) {
        const t = TECHNIQUES[m.tech];
        const c = CATEGORY_BY_ID[TECH_CAT[m.tech]];
        out.push({ id: m.tech, name: t.name, desc: `${t.desc} Tecnica unica di ${c.icon} ${c.name}: la possono usare solo ${c.who}.`, price: m.price, tag: `tecnica · ${c.name}`, owned: p.grimoire.includes(m.tech) });
      }
      out.push({ id: 'pozione', name: 'Pozione del viandante', desc: `Più cara che al villaggio, ma sei lontano da casa. Ne hai ${ctx.potions}/${MAX_POTIONS}.`, price: Math.round(POTION_PRICE * 1.6), tag: 'pozione', locked: ctx.potions >= MAX_POTIONS ? 'bisaccia piena' : undefined });
    }
  }
  return out;
}

/** Compra un'offerta: restituisce cosa è successo oppure il motivo per cui non si può. */
export function buy(shop: ShopId, id: string, p: Profile, ctx: ShopCtx): Bought | string {
  const offer = stock(shop, p, ctx).find((o) => o.id === id);
  if (!offer) return 'Non c’è più';
  if (offer.owned) return 'Ce l’hai già';
  if (offer.locked) return offer.locked;
  if (p.coins < offer.price) return 'Monete insufficienti';
  p.coins -= offer.price;
  if (shop === 'serraglio') {
    const r = buyPetOffer(id, p);
    if (typeof r === 'string') p.coins += offer.price;
    return r;
  }
  if (shop === 'fabbro') {
    p.armi.push(id);
    return { msg: `Hai comprato ${offer.name}`, weapon: id };
  }
  if (id.startsWith('item:')) {
    const it = ITEM_BY_ID[id.slice(5)];
    addItem(p.inv, it.id, 1);
    return { msg: `${it.name} nella bisaccia` };
  }
  if (id === 'pozione') return { msg: 'Una pozione in più nella bisaccia', potions: Math.min(MAX_POTIONS, ctx.potions + 1) };
  if (id === 'bisaccia') return { msg: 'Bisaccia piena', potions: MAX_POTIONS };
  if (id === 'busta-bronzo' || id === 'busta-argento') {
    p.freePacks.push(id === 'busta-bronzo' ? 'bronzo' : 'argento');
    return { msg: `${offer.name}: aprila al campo base` };
  }
  if (id === 'pergamena') {
    p.points++;
    p.shop = { ...(p.shop ?? { pergamene: 0 }), pergamene: (p.shop?.pergamene ?? 0) + 1 };
    return { msg: '+1 punto abilità' };
  }
  if (shop === 'sarto') {
    const [hid, sk] = id.split(':');
    p.heroes[hid].skins.push(sk);
    markNewSkin(p, hid, sk);
    return { msg: `${offer.name} è tua: indossala dall'armadio di casa o dalla bisaccia (Equipaggiamento)` };
  }
  if (id === 'pasto') return { msg: 'La squadra mangia e si rimette in forze', heal: true };
  if (id === 'dicerie') {
    const n = p.shop?.dicerie ?? 0;
    p.shop = { pergamene: p.shop?.pergamene ?? 0, dicerie: n + 1 };
    return { msg: RUMORS[n % RUMORS.length] };
  }
  if (id === 'allenamento' && ctx.hero && p.heroes[ctx.hero]) {
    const o = p.heroes[ctx.hero];
    o.level = Math.min(MAX_LEVEL, o.level + 1);
    if (o.level >= MAX_LEVEL) o.copies = 0;
    return { msg: `${heroById(ctx.hero).name} sale al livello ${o.level}!`, level: ctx.hero };
  }
  const uq = UNIQUE_BY_ID[id];
  if (uq) {
    p.grimoire.push(id);
    // subito sul secondo tasto dell'eroe: si prova appena usciti dalla bottega
    const o = p.heroes[uq.hero];
    if (o) {
      if (o.skill === id) o.skill = undefined;
      o.skill2 = id;
    }
    return { msg: `${heroById(uq.hero).name} ha imparato ${uq.name}! È sul secondo tasto abilità`, tech: id };
  }
  if (MERCHANT_TECHS.has(id)) {
    p.grimoire.push(id);
    return { msg: `Hai imparato ${TECHNIQUES[id].name}! Assegnala a un tasto dal Grimorio`, tech: id };
  }
  return 'Non c’è più';
}

export const RUMORS = [
  'Un ramingo con un carro pieno di lame gira nel Bosco dei Sussurri. Dicono che insegni a far danzare le spade.',
  'Nella Palude Grigia vive Melusina, una strega che parla con il fango. Il fango le risponde.',
  'Al Cimitero dei Re c’è uno che compra anime. E le rivende, a quanto pare.',
  'Sui Picchi di Cenere un vecchio fabbro di nome Cinerino ha rubato il fuoco alla montagna.',
];

/** Arma comprata: la scheda dell'arma (per la finestra "Nuova arma!"). */
export function boughtWeapon(id: string) {
  return ARMA_BY_ID[id];
}
