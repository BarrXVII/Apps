// Legami e amicizie: ogni abitante ha da 0 a 5 cuori. Si sale chiacchierando ogni giorno,
// facendo regali dalla bisaccia e portando a termine le sue missioni. I livelli sbloccano
// segreti, sconti, doni e, al massimo, un aiuto in battaglia.
import { story, type StoryProfile } from './story';

export const BOND_MAX = 100;
export const HEART = 20;
export const HEARTS_MAX = 5;

/** punti per la prima chiacchierata del giorno */
export const TALK_POINTS = 4;
/** punti per una missione consegnata a quell'abitante */
export const QUEST_POINTS = 10;
/** regalo qualunque / gradito / sgradito */
export const GIFT_POINTS = { normale: 5, gradito: 12, sgradito: 1 } as const;

export function bondPoints(p: StoryProfile, npc: string): number {
  return p.storia?.legami[npc]?.p ?? 0;
}

export function hearts(p: StoryProfile, npc: string): number {
  return Math.min(HEARTS_MAX, Math.floor(bondPoints(p, npc) / HEART));
}

/** Aggiunge (o toglie) punti; restituisce i cuori guadagnati (negativo se persi). */
export function addBond(p: StoryProfile, npc: string, amount: number): number {
  const s = story(p);
  const b = (s.legami[npc] ??= { p: 0 });
  const before = hearts(p, npc);
  b.p = Math.max(0, Math.min(BOND_MAX, Math.round(b.p + amount)));
  return hearts(p, npc) - before;
}

/** Prima chiacchierata del giorno con un abitante: qualche punto. */
export function dailyTalk(p: StoryProfile, npc: string, day: string): number {
  const s = story(p);
  const b = (s.legami[npc] ??= { p: 0 });
  if (b.day === day) return 0;
  b.day = day;
  return addBond(p, npc, TALK_POINTS);
}

/** Gusti degli abitanti (oggetti della bisaccia). */
export const TASTES: Record<string, { ama: string[]; odia?: string[] }> = {
  berta: { ama: ['torta', 'tisana', 'latte'], odia: ['vino'] },
  becchino: { ama: ['vino', 'formaggio', 'anguilla-fumo'], odia: ['torta'] },
  tito: { ama: ['torta', 'mela', 'latte'], odia: ['vino', 'idromele'] },
  bardo: { ama: ['idromele', 'vino', 'sidro'] },
  ramingo: { ama: ['carne', 'stufato', 'trota-brace'] },
  mirta: { ama: ['tisana', 'infuso', 'funghi'], odia: ['carne'] },
  capitano: { ama: ['carne', 'pane', 'sidro'] },
  cacciatrice: { ama: ['carne', 'stufato'] },
  fabbro: { ama: ['idromele', 'carne'] },
  cinerino: { ama: ['idromele', 'pesce-brace'] },
  ortensia: { ama: ['pane', 'formaggio'] },
  collezionista: { ama: ['carpa-dorata', 'piatto-reale', 'elisir-fenice'] },
  sindaco: { ama: ['vino', 'piatto-reale'] },
  cecilia: { ama: ['tisana', 'torta', 'latte'] },
  fabio: { ama: ['pesce', 'sidro'] },
  antonella: { ama: ['torta', 'tisana'] },
  maestra: { ama: ['tisana', 'infuso'] },
  esploratrice: { ama: ['acqua', 'pesce-oasi'] },
  melusina: { ama: ['anguilla', 'funghi'] },
};

export type GiftResult = { ok: false; why: string } | { ok: true; taste: 'gradito' | 'normale' | 'sgradito'; gained: number };

/** Un regalo al giorno per abitante. Non toglie l'oggetto: lo fa chi chiama, se ok. */
export function giveGift(p: StoryProfile, npc: string, item: string, day: string): GiftResult {
  const s = story(p);
  const b = (s.legami[npc] ??= { p: 0 });
  if (b.gift === day) return { ok: false, why: 'Per oggi hai già fatto un regalo a questa persona' };
  const t = TASTES[npc];
  const taste = t?.ama.includes(item) ? 'gradito' : t?.odia?.includes(item) ? 'sgradito' : 'normale';
  b.gift = day;
  return { ok: true, taste, gained: addBond(p, npc, GIFT_POINTS[taste]) };
}

export const GIFT_REPLY: Record<'gradito' | 'normale' | 'sgradito', string[]> = {
  gradito: ['Per me? Ma è proprio quello che mi piace! Grazie, davvero.', 'Oh! Come facevi a saperlo? Questo me lo tengo da parte.', 'Questo sì che è un regalo. Ti devo un favore, e io i favori li ricordo.'],
  normale: ['Grazie, è un pensiero gentile.', 'Non me l’aspettavo. Grazie.', 'Lo metto in dispensa. Grazie, amico mio.'],
  sgradito: ['Ehm… grazie. Lo regalerò a qualcuno.', 'Oh. Questo. Beh, è il pensiero che conta, no?'],
};

// ───────────────────────── cosa sblocca l'amicizia ─────────────────────────

export interface BondPerk {
  /** a 2 cuori: una confidenza */
  secret?: string;
  /** a 3 cuori: sconto (frazione) nella sua bottega */
  discount?: number;
  /** a 4 cuori: un dono */
  gift?: { item?: string; potions?: number; coins?: number; text: string };
  /** a 5 cuori: un oggetto unico */
  unique?: { gear: string; text: string };
  /** a 5 cuori: accorre in battaglia (una volta al giorno) con un alleato */
  ally?: { summon: 'lupo' | 'lupo-feroce' | 'scheletro' | 'torretta'; n: number; text: string };
}

export const PERKS: Record<string, BondPerk> = {
  berta: {
    secret: 'Sai perché versano l’acqua sul selciato, la sera? Mia nonna lo faceva sempre. Diceva che l’acqua tiene giù le cose che devono stare giù.',
    gift: { potions: 3, text: 'Tieni le pozioni di mia nonna. Erano per i giorni brutti. Credo che stiano arrivando.' },
    unique: { gear: 'anello-vita', text: 'Era il mio anello di nozze. Mio marito diceva che portava fortuna a chi combatte per gli altri. Ora è tuo.' },
  },
  becchino: {
    secret: 'Ti confido una cosa: certe notti le lapidi parlano. Non i morti: le pietre. E dicono tutte la stessa parola. «Sotto».',
    gift: { coins: 120, text: 'Monete trovate nelle bare. Ai morti non servono, e tu mi sembri uno che spende bene.' },
    unique: { gear: 'elmo-ossa', text: 'L’elmo del primo becchino di Pietranera. Duro come le ossa che ha seppellito.' },
    ally: { summon: 'scheletro', n: 2, text: 'Osvaldo fischia: due scheletri escono da terra e si mettono dalla tua parte!' },
  },
  tito: {
    secret: 'Lo sai che dal fienile si vede la fontana? Di notte l’acqua brilla di verde. Nessuno mi crede.',
    gift: { item: 'mela', text: 'Ti regalo le mie mele più belle! Le avevo nascoste dalla mamma.' },
    unique: { gear: 'cappuccio-cuoio', text: 'Il mio cappuccio portafortuna! Quando sarò grande me lo ridai, va bene?' },
  },
  bardo: {
    secret: 'Le mie ballate le ho imparate da mio nonno, e lui dal suo. Ce n’è una che nessuno vuole sentire: parla di un re senza volto.',
    gift: { coins: 80, text: 'Il ricavato della mia ultima serata. Una ballata su di te! Spendili in qualcosa di epico.' },
    unique: { gear: 'anello-vento', text: 'L’anello del primo cantastorie. Chi lo porta, si dice, non perde mai il ritmo. Nemmeno in battaglia.' },
  },
  ramingo: {
    secret: 'Ho un fratello, Ilario. È salito sui Picchi di Cenere tre anni fa. Non è tornato. Non ne parlo mai.',
    discount: 0.15,
    gift: { potions: 2, text: 'Due pozioni dei miei viaggi. Una sa di menta, l’altra di vittoria.' },
    unique: { gear: 'armatura-ranger', text: 'La mia armatura da ramingo. Era di Ilario. Lui vorrebbe che la portassi tu.' },
    ally: { summon: 'lupo-feroce', n: 1, text: 'Silvano scende dagli alberi col suo lupo: «Questo lo prendo io!»' },
  },
  mirta: {
    secret: 'Mia sorella dorme da un mese e non si sveglia. La chiamano la febbre del sigillo. Colpisce chi vive troppo vicino alla piazza.',
    discount: 0.1,
    gift: { potions: 5, text: 'Tutte le pozioni che avevo pronte. Tu ne avrai più bisogno di me.' },
    unique: { gear: 'anello-luna', text: 'L’anello di mia sorella. Quando si è svegliata, la prima cosa che ha detto è stata: «Dallo all’eroe».' },
  },
  capitano: {
    secret: 'Cinque dei miei uomini sono spariti al guado, l’anno scorso. Dico a tutti che sono disertori. Non è vero.',
    gift: { potions: 2, text: 'Razioni della guardia. Non dirlo al Podestà.' },
    unique: { gear: 'elmo-ferro', text: 'L’elmo del mio primo sergente. Era il migliore di tutti noi.' },
    ally: { summon: 'torretta', n: 1, text: 'La Capitana Ilde arriva con una balestra da assedio: «Fuoco a volontà!»' },
  },
  cacciatrice: {
    secret: 'Io e Silvano siamo cresciuti insieme. Quando suo fratello è sparito, ha smesso di ridere. Se lo ritrovi, sarò in debito con te per sempre.',
    gift: { item: 'carne', text: 'Cosciotti di cinghiale, li ho cacciati stamattina.' },
    unique: { gear: 'guanti-arciere', text: 'I miei guanti da arciera. Non sbagliano mai il primo colpo.' },
    ally: { summon: 'lupo', n: 2, text: 'Agnese fischia due volte: i suoi lupi corrono al tuo fianco!' },
  },
  fabbro: { discount: 0.1, gift: { coins: 60, text: 'Ti rendo un po’ di quello che hai speso da me. Ma solo un po’.' } },
  rocco: { discount: 0.1 },
  ginevra: { discount: 0.1 },
  cinerino: { discount: 0.1, unique: { gear: 'guanti-brace', text: 'Guanti forgiati nel cuore della montagna. Non temono nessun fuoco.' } },
  collezionista: { secret: 'Vuoi sapere un segreto gratis? Il re sotto la vostra piazza non ha mai pagato un debito in vita sua.', discount: 0.2 },
  melusina: { discount: 0.15, secret: 'Il fango ricorda: sotto il vostro villaggio c’è qualcosa che non è mai stato sepolto.' },
  fabio: { discount: 0.1, gift: { item: 'sidro', text: 'Una bottiglia della riserva speciale. Offre la casa.' } },
  cecilia: { gift: { item: 'tisana', text: 'Una tisana dei monti! La faccio io, con le erbe che trovo lassù.' } },
  sindaco: { gift: { coins: 150, text: 'Un rimborso spese dal fondo del municipio. Firma qui. E qui.' } },
  ortensia: { gift: { item: 'pane', text: 'Pane fatto col grano del granaio che hai salvato.' } },
};

/** Sconto nella bottega di un abitante (0 se non c'è o i cuori non bastano). */
export function discountOf(p: StoryProfile, npc: string): number {
  const d = PERKS[npc]?.discount ?? 0;
  return hearts(p, npc) >= 3 ? d : 0;
}

/** Doni e oggetti unici pronti da consegnare (una volta sola ciascuno). */
export function pendingGifts(p: StoryProfile, npc: string): { level: 4 | 5; text: string; item?: string; potions?: number; coins?: number; gear?: string }[] {
  const per = PERKS[npc];
  const s = story(p);
  const h = hearts(p, npc);
  const out: { level: 4 | 5; text: string; item?: string; potions?: number; coins?: number; gear?: string }[] = [];
  if (per?.gift && h >= 4 && !s.doni.includes(`${npc}:4`)) out.push({ level: 4, ...per.gift });
  if (per?.unique && h >= 5 && !s.doni.includes(`${npc}:5`)) out.push({ level: 5, text: per.unique.text, gear: per.unique.gear });
  return out;
}

export function claimGift(p: StoryProfile, npc: string, level: 4 | 5): void {
  const s = story(p);
  if (!s.doni.includes(`${npc}:${level}`)) s.doni.push(`${npc}:${level}`);
}

/** Amici al massimo che possono accorrere oggi in battaglia. */
export function alliesReady(p: StoryProfile, day: string): string[] {
  const s = story(p);
  return Object.keys(PERKS).filter((npc) => PERKS[npc].ally && hearts(p, npc) >= HEARTS_MAX && s.aiuti[npc] !== day);
}

export function heartsText(n: number): string {
  return '♥'.repeat(n) + '♡'.repeat(HEARTS_MAX - n);
}

/** Somma dei cuori con tutti: misura quanto il villaggio ti vuole bene. */
export function totalHearts(p: StoryProfile): number {
  return Object.keys(p.storia?.legami ?? {}).reduce((n, k) => n + hearts(p, k), 0);
}
