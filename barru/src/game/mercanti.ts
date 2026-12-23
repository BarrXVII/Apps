// I mercanti degli avamposti: in ognuno un banco di provviste (con la specialità del posto) e un
// armaiolo con due armi uniche; in sei di loro un terzo mercante, ognuno col suo mestiere.
// Solo dati e merce: chi vende cosa. Comprare lo fa shops.ts, i banchi li disegna render/avamposti.ts.
import type { AvampostoId } from './avamposti';
import type { Bought, Offer, ShopCtx, ShopDef } from './shops';
import type { Profile } from './save';
import { ARMI_AVAMPOSTI, DONI } from './armi-avamposti';
import { MAX_POTIONS } from './combat';
import { ITEM_BY_ID, addItem, countItem, effectLines, roomFor, stashPut } from './items';
import { COLTURE, COLTURA_BY_ID, MAX_SEMI, orto, semi } from './orto';
import { PET_ACCS, PET_FOOD, buyPetOffer } from './pets';
import { MAT_KIND_LABEL, addMat, matCount, matRoom, MAT_BY_ID } from './materials';
import { GEAR, gearPerks } from './gear';
import { calendarAt, dayIndex, SEASONS } from './calendar';
import { ESCHE, ESCA_BY_ID, LENZA, MAX_ESCHE, quanteEsche } from './esche';
import { MAX_MAPS, mapBlocked, mapPrice } from './treasure';

/** I mestieri dei mercanti in più: uno per avamposto, non di più. */
export type SpecialeId = 'semi' | 'mangimi' | 'pesca' | 'forgia' | 'accessori' | 'ventura';
export const SPECIALI: Record<SpecialeId, AvampostoId> = { semi: 'prati', mangimi: 'bosco', pesca: 'porto', forgia: 'cenere', accessori: 'dune', ventura: 'valico' };

export type MercanteShopId = `av-prov-${AvampostoId}` | `av-armi-${AvampostoId}` | `av-${SpecialeId}`;

/** Le provviste di ogni posto: la specialità locale per prima, poi le cose di sempre che lì si trovano. */
export const PROVVISTE: Record<AvampostoId, { locale: string; merce: string[] }> = {
  prati: { locale: 'focaccia-spighe', merce: ['pane', 'mela', 'uova', 'miele', 'latte', 'acqua', 'torta'] },
  bosco: { locale: 'castagne-tronco', merce: ['funghi', 'mela', 'miele', 'acqua', 'sidro', 'carne', 'pozione-grande'] },
  palude: { locale: 'infuso-giunco', merce: ['pane', 'funghi', 'erbe', 'acqua', 'tisana', 'pesce', 'pozione-pietra'] },
  cimitero: { locale: 'pane-veglia', merce: ['pane', 'formaggio', 'acqua', 'vino', 'tisana', 'pozione-grande'] },
  cenere: { locale: 'peperone-brace', merce: ['carne', 'pane', 'acqua', 'idromele', 'stufato', 'pozione-forza', 'pozione-grande'] },
  dune: { locale: 'datteri-oasi', merce: ['acqua', 'latte', 'spezie', 'pane', 'infuso', 'pozione-vento', 'pozione-grande'] },
  gelo: { locale: 'zuppa-focolare', merce: ['stufato', 'pane', 'latte', 'acqua', 'idromele', 'pozione-pietra', 'pozione-grande'] },
  selva: { locale: 'spiedo-viola', merce: ['funghi', 'erbe', 'acqua', 'tisana', 'infuso', 'pozione-furia', 'pozione-grande'] },
  porto: { locale: 'fritto-molo', merce: ['pesce', 'pane', 'cipolla', 'acqua', 'sidro', 'vino', 'pozione-fiato'] },
  valico: { locale: 'zuppa-radici', merce: ['pane', 'formaggio', 'stufato', 'acqua', 'vino', 'pozione-grande'] },
  sudest: { locale: 'te-guado', merce: ['mela', 'pesce', 'pane', 'acqua', 'erbe', 'pozione-vento', 'pozione-grande'] },
  sudovest: { locale: 'frittelle-ceppo', merce: ['mela', 'uova', 'miele', 'latte', 'acqua', 'carne', 'pozione-forza'] },
};

const prov = (id: AvampostoId, name: string, keeper: string, intro: string, color: string): [string, ShopDef] => [`av-prov-${id}`, { id: `av-prov-${id}`, name, keeper, intro, color }];
const arm = (id: AvampostoId, name: string, keeper: string, intro: string, color: string): [string, ShopDef] => [`av-armi-${id}`, { id: `av-armi-${id}`, name, keeper, intro, color }];
const spe = (id: SpecialeId, name: string, keeper: string, intro: string, color: string): [string, ShopDef] => [`av-${id}`, { id: `av-${id}`, name, keeper, intro, color }];

export const MERCANTI = Object.fromEntries([
  prov('prati', 'Banco del pane', 'av-nunzia', 'Il pane è di stamattina. Quello di ieri lo mangia Oreste.', '#ffd76a'),
  arm('prati', 'Rastrelliera di Oreste', 'av-oreste', 'Attrezzi da campo. Solo che il campo, ogni tanto, morde.', '#d8b04a'),
  prov('bosco', 'Dispensa dei guardaboschi', 'av-bastiano', 'Funghi buoni. Quelli cattivi li ho già assaggiati io.', '#a8c060'),
  arm('bosco', 'Rastrelliera di Ilaria', 'av-ilaria', 'Corda di tendine, legno di cuore. Prova il peso, poi parliamo.', '#8fd060'),
  prov('palude', 'Banco delle erbe', 'av-fiorenza', 'Tutto raccolto a mano. Una volta sola con la mano sbagliata.', '#a8d07a'),
  arm('palude', 'Attrezzi del traghettatore', 'av-quinto', 'Fanno luce, fanno male. A volte tutte e due le cose insieme.', '#c0ff7a'),
  prov('cimitero', 'Dispensa della cappella', 'av-celso', 'Pane per chi veglia, vino per chi ricorda.', '#e8dcb0'),
  arm('cimitero', 'Ferri della veglia', 'av-mafalda', 'Li tengo puliti. Non chiedermi da cosa.', '#d8c8ff'),
  prov('cenere', 'Griglia dei picchi', 'av-dalia', 'La griglia è una pietra calda. Le pietre qui sono tutte calde.', '#ff9a5a'),
  arm('cenere', 'Fucina di Egidio', 'av-egidio', 'Non tocco mai la forgia: poso il ferro per terra e aspetto.', '#ff7a2a'),
  prov('dune', 'Bancarella dell’oasi', 'av-leila', 'Datteri, acqua fresca, ombra. L’ombra è in omaggio.', '#ffd080'),
  arm('dune', 'Lame della carovana', 'av-samir', 'Vengono da lontano. Come tutti, qui.', '#ffe0a0'),
  prov('gelo', 'Pentola del focolare', 'av-gunnar', 'Zuppa. Se vuoi altro, c’è altra zuppa.', '#bfe0f0'),
  arm('gelo', 'Trofei di Astrid', 'av-astrid', 'Osso, zanna, ghiaccio. Il ferro quassù si spezza e basta.', '#a8e4ff'),
  prov('selva', 'Spiedi di Folco', 'av-folco', 'Questi li ho provati tutti. Vedi? Sto benissimo. Quasi.', '#e0a0e8'),
  arm('selva', 'Colture di Micol', 'av-micol', 'Non le ho costruite: le ho fatte crescere.', '#8af0d8'),
  prov('porto', 'Banco del pescato', 'av-marinella', 'Pescato stanotte, fritto adesso. Attento che scotta.', '#7fd0f0'),
  arm('porto', 'Ferri del porto', 'av-salvo', 'Roba di mare: pesante, bagnata e affidabile.', '#6ad0e8'),
  prov('valico', 'Cucina di Costanza', 'av-costanza', 'Siediti, mangia, poi paghi. Anzi no: prima paghi.', '#f0c890'),
  arm('valico', 'Armi della vecchia guardia', 'av-ruggero', 'Le ho portate io per vent’anni. Adesso tocca a qualcuno con la schiena buona.', '#ffe28a'),
  prov('sudest', 'Bisaccia della contaviandanti', 'av-zita', 'Un sassolino, un sorso di tè. È la regola del guado.', '#9fe0c0'),
  arm('sudest', 'Lavori del guado', 'av-amedeo', 'Canna, conchiglia e spago: il guado dà quello che ha.', '#7ff0d0'),
  prov('sudovest', 'Merenda dei boscaioli', 'av-delfino', 'Chi taglia legna mangia per tre. Chi guarda, per due.', '#e8b070'),
  arm('sudovest', 'Intagli di Ersilia', 'av-ersilia', 'Il legno decide cosa diventare. Questi volevano litigare.', '#f0c080'),
  spe('semi', 'Semi di Amaranta', 'av-amaranta', 'Un seme è una promessa con la buccia. Io vendo promesse mantenute.', '#a8e070'),
  spe('mangimi', 'Mangimi di Gildo', 'av-gildo', 'Le bestie non si comprano: si nutrono. E poi decidono loro.', '#e8b04a'),
  spe('pesca', 'Esche di Nando', 'av-nando', 'Il pesce ha sempre ragione. L’esca serve a fargli cambiare idea.', '#6ad0e8'),
  spe('forgia', 'Metalli di Brunello', 'av-brunello', 'Pesati uno per uno. La bilancia è onesta, io quasi.', '#ff9a5a'),
  spe('accessori', 'Ori di Zahra', 'av-zahra', 'Ogni giorno la carovana porta altro. Quello che ti piace oggi, domani è a un altro dito.', '#ffd23f'),
  spe('ventura', 'Zaino di Fiammetta', 'av-fiammetta', 'Mappe, botti e tagliole. Non chiedere come le ho avute e io non chiedo come le usi.', '#ff8a5a'),
]) as Record<MercanteShopId, ShopDef>;

export const isMercante = (id: string): id is MercanteShopId => id.startsWith('av-');
/** le armi vendute in un avamposto */
export const armiDi = (posto: AvampostoId) => ARMI_AVAMPOSTI.filter((a) => a.from.kind === 'avamposto' && a.from.posto === posto);

const CLS = { mischia: 'mischia', freccia: 'tiro', dardo: 'magia' } as const;
const pct = (n: number) => `+${Math.round(n * 100)}%`;
/** prezzo dei materiali: caro rispetto a picchiarli dalle vene, ma ci sono sempre */
const PREZZO_MAT: [string, number][] = [['ferro-grezzo', 26], ['quarzo', 30], ['argento-lunare', 62], ['ferro-nero', 130], ['cristallo-runico', 150], ['essenza-fuoco', 95]];
const GEMME = ['rubino', 'zaffiro', 'smeraldo', 'topazio', 'ametista'];

/** gli accessori sul banco di Zahra: cambiano ogni giorno del mondo, mai quelli dei boss né le leggende */
export function accessoriDi(giorno: number): typeof GEAR {
  const pool = GEAR.filter((g) => g.tier > 0 && !g.boss && g.rarity !== 'leggendaria' && g.slot !== 'armatura');
  return Array.from({ length: 5 }, (_, i) => pool[(giorno * 5 + i * 4 + Math.floor(giorno / pool.length)) % pool.length]).filter((g, i, l) => l.indexOf(g) === i);
}
const PREZZO_GEAR: Record<string, number> = { comune: 160, rara: 460, epica: 1150 };

/** La merce di un mercante degli avamposti. */
export function merceDi(shop: MercanteShopId, p: Profile, ctx: ShopCtx): Offer[] {
  const out: Offer[] = [];
  const oggetto = (id: string, price: number, tag?: string, nota = '') => {
    const it = ITEM_BY_ID[id];
    const have = countItem(p.inv, id);
    out.push({ id: `item:${id}`, name: it.name, desc: `${nota}${effectLines(it).join(' · ') || it.desc}${have ? ` · ne hai ${have}` : ''}`, price, tag: tag ?? it.kind, icon: `item:${id}`, locked: roomFor(p.inv, id) <= 0 ? 'bisaccia piena' : undefined });
  };
  if (shop.startsWith('av-prov-')) {
    const { locale, merce } = PROVVISTE[shop.slice(8) as AvampostoId];
    oggetto(locale, ITEM_BY_ID[locale].price, 'specialità del posto', '');
    out.push({ id: 'pozione', name: 'Pozione curativa', desc: `Cura la squadra in battaglia. Ne hai ${ctx.potions}/${MAX_POTIONS}.`, price: 55, tag: 'pozione', icon: 'item:pozione', locked: ctx.potions >= MAX_POTIONS ? 'bisaccia piena' : undefined });
    // un po' più caro che al villaggio: qui le provviste arrivano a spalla
    for (const id of merce) oggetto(id, Math.max(ITEM_BY_ID[id].price + 1, Math.round(ITEM_BY_ID[id].price * 1.15)));
    return out;
  }
  if (shop.startsWith('av-armi-')) {
    for (const a of armiDi(shop.slice(8) as AvampostoId)) {
      if (a.from.kind !== 'avamposto') continue;
      const piu = [a.hp && `vita ${pct(a.hp)}`, a.rate && `colpi ${pct(a.rate)}`, a.crit && `critico ${pct(a.crit)}`].filter(Boolean);
      out.push({
        id: a.id,
        name: a.name,
        desc: `Attacco ${pct(a.atk)}${piu.length ? `, ${piu.join(', ')}` : ''}. ${DONI[a.dono!].name}: ${DONI[a.dono!].desc}.`,
        price: a.from.price,
        tag: `${a.rarity} · ${CLS[a.cls]} · solo qui`,
        icon: `arma:${a.id}`,
        owned: p.armi.includes(a.id),
        locked: p.fame < a.from.fame ? `serve Fama ${a.from.fame}` : undefined,
      });
    }
    return out;
  }
  switch (shop.slice(3) as SpecialeId) {
    case 'semi': {
      const se = calendarAt(ctx.tempo ?? p.tempo ?? 0).season;
      for (const c of COLTURE) {
        const n = semi(p, c.id);
        out.push({ id: `semi:${c.id}`, name: `Semi: ${c.nome}`, desc: `Tre semi per l’orto del villaggio. Crescono meglio in ${c.stag.map((s) => SEASONS[s].name.toLowerCase()).join(' e ')}. Ne hai ${n}.`, price: c.price * 3 - 1, tag: c.stag.includes(se) ? 'di stagione' : 'semi', icon: `item:${c.item}`, locked: n + 3 > MAX_SEMI ? 'sacchetto pieno' : undefined });
      }
      break;
    }
    case 'mangimi': {
      const n = p.petFood ?? 0;
      out.push({ id: 'pet-food', name: PET_FOOD.name, desc: `Rafforzano il legame: il compagno sale di livello. Ne hai ${n}.`, price: PET_FOOD.price, tag: 'compagni', icon: 'item:bocconcino', locked: n >= 99 ? 'ne hai troppi' : undefined });
      out.push({ id: 'pet-food-5', name: 'Sacco di bocconcini', desc: 'Cinque bocconcini al prezzo di quattro.', price: PET_FOOD.price * 4, tag: 'compagni', icon: 'item:bocconcino', locked: n + 5 > 99 ? 'ne hai troppi' : undefined });
      oggetto('biada', ITEM_BY_ID.biada.price, 'cavalcature');
      oggetto('mela', 7, 'uno spuntino');
      for (const a of PET_ACCS) out.push({ id: `acc:${a.id}`, name: a.name, desc: a.desc, price: a.price, tag: a.kind, icon: `item:${a.id}`, owned: (p.petAccs ?? []).includes(a.id) });
      break;
    }
    case 'pesca':
      for (const e of [...ESCHE].reverse()) {
        const n = quanteEsche(p, e.id);
        out.push({ id: `esca:${e.id}`, name: `${e.name} ×3`, desc: `${e.desc} Ne hai ${n}.`, price: e.price * 3, tag: 'esca', icon: `item:${e.id}`, locked: n + 3 > MAX_ESCHE ? 'ne hai troppe' : undefined });
      }
      out.push({ id: LENZA.id, name: LENZA.name, desc: LENZA.desc, price: LENZA.price, tag: 'attrezzo', icon: `item:${LENZA.id}`, owned: !!p.lenza });
      oggetto('pesce', 22);
      break;
    case 'forgia': {
      const gemma = GEMME[dayIndex(ctx.tempo ?? p.tempo ?? 0) % GEMME.length];
      for (const [id, price] of [...PREZZO_MAT, [gemma, 420] as [string, number]]) {
        const m = MAT_BY_ID[id];
        out.push({ id: `mat:${id}`, name: m.name, desc: `${MAT_KIND_LABEL[m.kind]} per la forgia. ${id === gemma ? 'È la gemma di oggi: domani ne arriva un’altra. ' : ''}Ne hai ${matCount(p, id)}.`, price, tag: id === gemma ? 'gemma del giorno' : MAT_KIND_LABEL[m.kind], icon: `item:${id}`, locked: matRoom(p, id) < 1 ? 'sacca piena' : undefined });
      }
      break;
    }
    case 'accessori':
      for (const g of accessoriDi(dayIndex(ctx.tempo ?? p.tempo ?? 0))) out.push({ id: `gear:${g.id}`, name: g.name, desc: `${gearPerks(g).join(' · ')}. Solo per oggi.`, price: PREZZO_GEAR[g.rarity], tag: `${g.rarity} · ${g.slot}`, icon: `item:${g.id}`, owned: p.gear.includes(g.id) });
      break;
    case 'ventura': {
      const why = mapBlocked(p);
      out.push({ id: 'mappa-tesoro', name: 'Mappa del tesoro', desc: `Un pezzo di mappa con una croce e un indizio. Ne hai ${p.tesori?.mappe.length ?? 0}/${MAX_MAPS}.`, price: Math.round(mapPrice(p) * 1.1), tag: 'tesoro', icon: 'item:mappa', locked: why ?? undefined });
      for (const id of ['bomba', 'olio', 'fumogeno', 'tagliola']) oggetto(id, ITEM_BY_ID[id].price);
      out.push({ id: 'assortimento', name: 'Zaino pronto', desc: 'Una bomba, una fiasca d’olio, un fumogeno e una tagliola: costa meno che presi uno a uno.', price: 105, tag: 'scorta', icon: 'item:bomba', locked: ['bomba', 'olio', 'fumogeno', 'tagliola'].some((id) => roomFor(p.inv, id) < 1) || !assortimentoEntra(p) ? 'bisaccia piena' : undefined });
      break;
    }
  }
  return out;
}

const assortimentoEntra = (p: Profile) => {
  const prova = p.inv.map((s) => ({ ...s }));
  return ['bomba', 'olio', 'fumogeno', 'tagliola'].every((id) => addItem(prova, id, 1));
};

/** Cosa succede comprando le cose che solo questi mercanti hanno (monete già tolte). null: ci pensa shops.ts. */
export function compraDa(shop: MercanteShopId, id: string, p: Profile): Bought | string | null {
  if (shop.startsWith('av-armi-')) {
    p.armi.push(id);
    return { msg: `Hai comprato ${ARMI_AVAMPOSTI.find((a) => a.id === id)!.name}`, weapon: id };
  }
  const [k, x] = id.split(':');
  if (k === 'semi') {
    const o = orto(p);
    o.semi[x] = (o.semi[x] ?? 0) + 3;
    return { msg: `${COLTURA_BY_ID[x].nome}: ora hai ${o.semi[x]} semi` };
  }
  if (id === 'pet-food-5') {
    p.petFood = (p.petFood ?? 0) + 5;
    return { msg: `Bocconcini: ne hai ${p.petFood}` };
  }
  if (id === 'pet-food' || k === 'acc') return buyPetOffer(id, p);
  if (k === 'esca') {
    const e = (p.esche ??= {});
    e[x] = (e[x] ?? 0) + 3;
    return { msg: `${ESCA_BY_ID[x].name}: ne hai ${e[x]}. Si usano da sole quando peschi` };
  }
  if (id === LENZA.id) {
    p.lenza = true;
    return { msg: 'Lenza nuova: la zona verde è più larga a ogni lancio' };
  }
  if (k === 'mat') {
    addMat(p, x, 1);
    return { msg: `${MAT_BY_ID[x].name} nella sacca della forgia` };
  }
  if (k === 'gear') {
    p.gear.push(x);
    if (!addItem(p.inv, x, 1)) stashPut(p.stash, x, 1);
    return { msg: `Hai comprato ${ITEM_BY_ID[x].name}`, gear: x };
  }
  if (id === 'assortimento') {
    for (const q of ['bomba', 'olio', 'fumogeno', 'tagliola']) addItem(p.inv, q, 1);
    return { msg: 'Lo zaino pronto è nella bisaccia' };
  }
  return null;
}

/** In due parole, cosa si trova da questo mercante (per la mappa). */
export function cosaVende(shop: MercanteShopId): { tipo: string; info: string } {
  if (shop.startsWith('av-prov-')) return { tipo: 'Provviste', info: `${ITEM_BY_ID[PROVVISTE[shop.slice(8) as AvampostoId].locale].name}, cibi e pozioni` };
  if (shop.startsWith('av-armi-')) return { tipo: 'Armi uniche', info: armiDi(shop.slice(8) as AvampostoId).map((a) => a.name).join(', ') };
  return {
    tipo: 'Mercante speciale',
    info: { semi: 'semi per l’orto', mangimi: 'bocconcini, collari e biada', pesca: 'esche e lenze', forgia: 'metalli e gemme da forgia', accessori: 'anelli, amuleti e altro, ogni giorno diversi', ventura: 'mappe del tesoro e arnesi' }[shop.slice(3) as SpecialeId],
  };
}
