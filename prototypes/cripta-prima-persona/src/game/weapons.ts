// Armi da trovare nelle Terre di Pietranera: nei forzieri di ogni regione, lasciate dai boss
// o piantate su altari nascosti. Ogni arma va bene per una classe d'eroi (mischia, tiro, magia),
// cambia le statistiche di chi la impugna e si vede nella sua mano.
import type { AttackKind, Rarity, Stats, Weapon } from './heroes';
import type { RegionId } from './overworld';
import type { Forged } from './forge';
import type { AvampostoId } from './avamposti';
import { ARMI_AVAMPOSTI, DONI, type DonoId, type Sagoma } from './armi-avamposti';

export interface ArmaDef {
  id: string;
  name: string;
  cls: AttackKind;
  /** modello 3D usato in mano all'eroe */
  look: Weapon;
  /** modello tutto suo (armi degli avamposti): `look` resta il modo di impugnarla e di colpire */
  sagoma?: Sagoma;
  rarity: Rarity;
  /** colore delle parti luminose (lama, gemma) */
  glow?: string;
  trim?: string;
  /** bonus in frazione: 0.1 = +10% */
  atk: number;
  hp?: number;
  rate?: number;
  /** probabilità di critico in più (0.05 = +5 punti) */
  crit?: number;
  /** furto di vita sui colpi */
  lifesteal?: number;
  /** i colpi incendiano */
  burn?: boolean;
  /** i colpi rallentano di questa frazione */
  slow?: number;
  /** dono dell'avamposto: scatta ogni pochi colpi a segno (vedi armi-avamposti.ts) */
  dono?: DonoId;
  lore: string;
  /** grado, elemento e gemme dati alla forgia (solo nelle armi forgiate, vedi forge.ts) */
  forge?: Forged;
  /** chiave dell'arma forgiata (id + forgia): cambia quando la si forgia, così il modello si rifà */
  key?: string;
  /** dove si trova */
  from: { kind: 'forziere'; region: RegionId } | { kind: 'boss'; boss: string } | { kind: 'altare'; landmark: string } | { kind: 'negozio'; price: number; fame: number } | { kind: 'segreto'; place: string } | { kind: 'avamposto'; posto: AvampostoId; price: number; fame: number };
}

export const CLASS_LABEL: Record<AttackKind, string> = { mischia: 'Mischia', freccia: 'Tiro', dardo: 'Magia' };

export const ARMI: ArmaDef[] = [
  // ───── Prati del Vespro ─────
  { id: 'mannaia-boscaiolo', name: 'Mannaia del boscaiolo', cls: 'mischia', look: 'padella', rarity: 'comune', atk: 0.08, rate: 0.05, lore: 'Taglia legna, radici e topi con la stessa grazia.', from: { kind: 'forziere', region: 'prati' } },
  { id: 'bastone-nocciolo', name: 'Bastone di nocciolo', cls: 'dardo', look: 'bastone-fiori', rarity: 'comune', glow: '#f2e27a', atk: 0.08, hp: 0.06, lore: 'Fiorisce anche d’inverno, dicono le vecchie.', from: { kind: 'forziere', region: 'prati' } },
  { id: 'arco-frassino', name: 'Arco di frassino', cls: 'freccia', look: 'arco', rarity: 'comune', atk: 0.08, rate: 0.06, lore: 'Leggero, preciso, un po’ storto.', from: { kind: 'forziere', region: 'prati' } },
  // ───── Bosco dei Sussurri ─────
  { id: 'lancia-cacciatore', name: 'Lancia del cacciatore', cls: 'mischia', look: 'lancia', rarity: 'rara', glow: '#9fe07a', trim: '#6a8a3a', atk: 0.14, crit: 0.04, lore: 'La punta è d’osso di lupo, il manico di quercia.', from: { kind: 'forziere', region: 'bosco' } },
  { id: 'verga-sussurri', name: 'Verga dei sussurri', cls: 'dardo', look: 'bastone-vento', rarity: 'rara', glow: '#b8ffcf', trim: '#5a8a6a', atk: 0.14, rate: 0.08, lore: 'Chi la impugna sente gli alberi parlare. Male di lui.', from: { kind: 'forziere', region: 'bosco' } },
  { id: 'arco-tasso', name: 'Arco di tasso', cls: 'freccia', look: 'arco', rarity: 'rara', glow: '#9fe07a', trim: '#3d5a2a', atk: 0.14, crit: 0.05, lore: 'Il legno più velenoso del bosco fa gli archi migliori.', from: { kind: 'forziere', region: 'bosco' } },
  // ───── Palude Grigia ─────
  { id: 'falce-palude', name: 'Falce di giunco', cls: 'mischia', look: 'falce', rarity: 'rara', glow: '#8affd0', trim: '#3a6a5a', atk: 0.15, slow: 0.25, lore: 'Lascia nei tagli un fango freddo che impaccia.', from: { kind: 'forziere', region: 'palude' } },
  { id: 'bastone-brina', name: 'Bastone di brina', cls: 'dardo', look: 'bastone-ghiaccio', rarity: 'rara', glow: '#7cd0ff', trim: '#bde0fe', atk: 0.15, slow: 0.3, lore: 'Gela le dita di chi lo tiene, e peggio quelle dei nemici.', from: { kind: 'forziere', region: 'palude' } },
  { id: 'arco-giunco', name: 'Arco di giunco nero', cls: 'freccia', look: 'arco', rarity: 'rara', glow: '#c0ff6a', trim: '#2a3a2a', atk: 0.15, lifesteal: 0.04, lore: 'Le sue frecce bevono un sorso di chi colpiscono.', from: { kind: 'forziere', region: 'palude' } },
  // ───── Cimitero dei Re ─────
  { id: 'mazza-sacerdote', name: 'Mazza del sacerdote', cls: 'mischia', look: 'mazza-sacra', rarity: 'epica', glow: '#ffe28a', trim: '#c9a227', atk: 0.22, hp: 0.1, lifesteal: 0.05, lore: 'Benedetta tre volte, maledetta una.', from: { kind: 'forziere', region: 'cimitero' } },
  { id: 'scettro-re-morti', name: 'Scettro dei re morti', cls: 'dardo', look: 'scettro-ossa', rarity: 'epica', glow: '#b98cff', trim: '#4a3a6a', atk: 0.22, lifesteal: 0.06, lore: 'Sette re lo hanno stretto. Nessuno l’ha lasciato di sua volontà.', from: { kind: 'forziere', region: 'cimitero' } },
  { id: 'giavellotto-spettrale', name: 'Giavellotto spettrale', cls: 'freccia', look: 'lancia', rarity: 'epica', glow: '#9fd8ff', trim: '#5a6a8a', atk: 0.22, crit: 0.08, lore: 'Torna sempre nella mano, anche quando non vuoi.', from: { kind: 'forziere', region: 'cimitero' } },
  // ───── Picchi di Cenere ─────
  { id: 'martello-brace', name: 'Martello di brace', cls: 'mischia', look: 'martello', rarity: 'epica', glow: '#ff7a1a', trim: '#8a3a1a', atk: 0.24, burn: true, lore: 'Forgiato nella lava e mai più raffreddato.', from: { kind: 'forziere', region: 'cenere' } },
  { id: 'globo-cenere', name: 'Globo di cenere', cls: 'dardo', look: 'globo', rarity: 'epica', glow: '#ff9a3a', trim: '#5a2a1a', atk: 0.24, burn: true, lore: 'Dentro arde ancora il fuoco che ha bruciato i picchi.', from: { kind: 'forziere', region: 'cenere' } },
  { id: 'arco-infuocato', name: 'Arco infuocato', cls: 'freccia', look: 'arco', rarity: 'epica', glow: '#ffb02e', trim: '#8a2a10', atk: 0.24, burn: true, lore: 'Le frecce si accendono da sole appena scoccate.', from: { kind: 'forziere', region: 'cenere' } },
  // ───── Dune di Sale ─────
  { id: 'scimitarra-sale', name: 'Scimitarra di sale', cls: 'mischia', look: 'katana', rarity: 'epica', glow: '#ffd88a', trim: '#b8862e', atk: 0.26, crit: 0.07, lore: 'Il sale l’ha affilata più di qualsiasi cote.', from: { kind: 'forziere', region: 'dune' } },
  { id: 'scettro-miraggio', name: 'Scettro del miraggio', cls: 'dardo', look: 'scettro-ossa', rarity: 'epica', glow: '#7cf0ff', trim: '#c9a227', atk: 0.26, rate: 0.08, lore: 'Colpisce dove il nemico crede di non essere.', from: { kind: 'forziere', region: 'dune' } },
  { id: 'arco-carovana', name: 'Arco del carovaniere', cls: 'freccia', look: 'arco', rarity: 'epica', glow: '#ffc06a', trim: '#6a4a2a', atk: 0.26, lifesteal: 0.04, lore: 'Ha difeso cento carovane. Ne ha perse due, per poco.', from: { kind: 'forziere', region: 'dune' } },
  // ───── Ghiacci di Brinamorta ─────
  { id: 'ascia-brina', name: 'Ascia di brina', cls: 'mischia', look: 'martello', rarity: 'epica', glow: '#9fe7ff', trim: '#5a7a9a', atk: 0.27, slow: 0.3, lore: 'Dove cade, il terreno si copre di ghiaccio.', from: { kind: 'forziere', region: 'gelo' } },
  { id: 'verga-aurora', name: 'Verga dell’aurora', cls: 'dardo', look: 'bastone-ghiaccio', rarity: 'epica', glow: '#a8ffdc', trim: '#e8fbff', atk: 0.27, slow: 0.25, hp: 0.08, lore: 'Nelle notti lunghe si accende di verde da sola.', from: { kind: 'forziere', region: 'gelo' } },
  { id: 'arco-tormenta', name: 'Arco della tormenta', cls: 'freccia', look: 'arco', rarity: 'epica', glow: '#d8f4ff', trim: '#3a4a5a', atk: 0.27, crit: 0.07, lore: 'Le frecce fischiano come il vento dei ghiacci.', from: { kind: 'forziere', region: 'gelo' } },
  // ───── Selva delle Spore ─────
  { id: 'falce-micelio', name: 'Falce del micelio', cls: 'mischia', look: 'falce', rarity: 'epica', glow: '#7dffb0', trim: '#5a3a7a', atk: 0.28, lifesteal: 0.06, lore: 'Dalle ferite che apre nascono funghi minuscoli.', from: { kind: 'forziere', region: 'selva' } },
  { id: 'globo-spore', name: 'Globo di spore', cls: 'dardo', look: 'globo', rarity: 'epica', glow: '#c88aff', trim: '#3a2a4a', atk: 0.28, rate: 0.08, lore: 'Dentro respira qualcosa. Meglio non aprirlo.', from: { kind: 'forziere', region: 'selva' } },
  { id: 'arco-radice', name: 'Arco di radice', cls: 'freccia', look: 'arco', rarity: 'epica', glow: '#b6ff6a', trim: '#4a3a2a', atk: 0.28, slow: 0.25, lore: 'È ancora vivo: ogni tanto mette una foglia.', from: { kind: 'forziere', region: 'selva' } },
  // ───── Lasciate dai boss ─────
  { id: 'mannaia-re-ratto', name: 'Mannaia del Re Ratto', cls: 'mischia', look: 'padella', rarity: 'epica', glow: '#ffd166', trim: '#8a6a20', atk: 0.22, lifesteal: 0.08, rate: 0.08, lore: 'Unta, dentata, regale.', from: { kind: 'boss', boss: 'boss-ratto' } },
  { id: 'arco-seta', name: 'Arco di Seta', cls: 'freccia', look: 'arco', rarity: 'leggendaria', glow: '#ff4a8a', trim: '#2b1d2f', atk: 0.3, slow: 0.35, rate: 0.1, lore: 'La corda è un filo della Regina: non si spezza mai.', from: { kind: 'boss', boss: 'boss-ragno' } },
  { id: 'spadone-ossa', name: 'Spadone d’Ossa', cls: 'mischia', look: 'spada-scudo', rarity: 'leggendaria', glow: '#ff4d4d', trim: '#d8d2c2', atk: 0.3, hp: 0.15, crit: 0.05, lore: 'Lama e scudo del Cavaliere, ancora caldi della sua rabbia.', from: { kind: 'boss', boss: 'boss-cavaliere' } },
  { id: 'cuore-lava', name: 'Nucleo di magma', cls: 'dardo', look: 'globo', rarity: 'leggendaria', glow: '#ff6b00', trim: '#3d2b1f', atk: 0.32, burn: true, crit: 0.06, lore: 'Batte ancora. Piano, ma batte.', from: { kind: 'boss', boss: 'boss-golem' } },
  { id: 'pungiglione-imperiale', name: 'Pungiglione imperiale', cls: 'mischia', look: 'lancia', rarity: 'leggendaria', glow: '#ffd23f', trim: '#a8742a', atk: 0.36, crit: 0.08, rate: 0.08, lore: 'Il veleno dell’Imperatore non si è ancora seccato.', from: { kind: 'boss', boss: 'boss-scorpione' } },
  { id: 'zanna-wyrm', name: 'Zanna del Wyrm', cls: 'mischia', look: 'spada-scudo', rarity: 'leggendaria', glow: '#e8fbff', trim: '#8fbedf', atk: 0.37, hp: 0.15, slow: 0.35, lore: 'Una zanna di ghiaccio che non si scioglie, nemmeno nel fuoco.', from: { kind: 'boss', boss: 'boss-wyrm' } },
  { id: 'cuore-spore', name: 'Cuore della Madre', cls: 'dardo', look: 'bastone-fiori', rarity: 'leggendaria', glow: '#7dffb0', trim: '#6a3a8a', atk: 0.38, lifesteal: 0.08, hp: 0.1, lore: 'Batte piano, e ogni battito spande un po’ di vita.', from: { kind: 'boss', boss: 'boss-spore' } },
  { id: 'maglio-ottone', name: 'Maglio di Ottone', cls: 'mischia', look: 'serratura', rarity: 'leggendaria', glow: '#8fe8ff', trim: '#c88c42', atk: 0.37, hp: 0.12, crit: 0.06, lore: 'La testa è una serratura. Chi la prende in fronte, di solito, si apre.', from: { kind: 'boss', boss: 'boss-custode' } },
  // ───── Altari nascosti ─────
  { id: 'lama-alba', name: 'Lama dell’Alba', cls: 'mischia', look: 'katana', rarity: 'leggendaria', glow: '#ffe9a0', trim: '#c9a227', atk: 0.35, crit: 0.1, rate: 0.1, lore: 'Piantata nella pietra della Torre, aspettava una mano degna.', from: { kind: 'altare', landmark: 'torre' } },
  { id: 'bastone-stelle', name: 'Bastone delle Stelle', cls: 'dardo', look: 'bastone-vento', rarity: 'leggendaria', glow: '#c8b0ff', trim: '#3a2e5c', atk: 0.35, rate: 0.12, hp: 0.1, lore: 'Caduto nel Lago Nero una notte senza luna.', from: { kind: 'altare', landmark: 'lago-nero' } },
  { id: 'arco-vespro', name: 'Arco del Vespro', cls: 'freccia', look: 'arco', rarity: 'leggendaria', glow: '#ffb86b', trim: '#6a3a1a', atk: 0.35, crit: 0.1, lifesteal: 0.05, lore: 'Nascosto nella Quercia Cava dal primo cacciatore di Pietranera.', from: { kind: 'altare', landmark: 'quercia-cava' } },
  // ───── Bottega di Gualtiero (si comprano) ─────
  { id: 'spada-pietranera', name: 'Spada di Pietranera', cls: 'mischia', look: 'spada-scudo', rarity: 'rara', glow: '#d8e2ff', trim: '#8a8f98', atk: 0.13, hp: 0.08, lore: 'La spada della guardia del villaggio, battuta da Gualtiero in persona.', from: { kind: 'negozio', price: 380, fame: 1 } },
  { id: 'arco-guardia', name: 'Arco della guardia', cls: 'freccia', look: 'arco', rarity: 'rara', glow: '#ffe9a8', trim: '#6a4a2a', atk: 0.13, rate: 0.07, lore: 'Tirato dalle mura per vent’anni, non ha mai mancato una gazza.', from: { kind: 'negozio', price: 380, fame: 1 } },
  { id: 'bastone-mirto', name: 'Bastone di mirto', cls: 'dardo', look: 'bastone-fiori', rarity: 'rara', glow: '#c8ff9a', trim: '#4a6a2a', atk: 0.13, hp: 0.08, lore: 'Mirta ci ha intrecciato le sue erbe migliori. Profuma ancora.', from: { kind: 'negozio', price: 380, fame: 1 } },
  { id: 'ascia-gualtiero', name: 'Ascia di Gualtiero', cls: 'mischia', look: 'martello', rarity: 'epica', glow: '#ffb35c', trim: '#5a3020', atk: 0.21, crit: 0.06, lore: 'Il capolavoro del fabbro. Non la vende a chiunque.', from: { kind: 'negozio', price: 1100, fame: 8 } },
  { id: 'balestra-fosco', name: 'Arco a leva di Fosco', cls: 'freccia', look: 'arco', rarity: 'epica', glow: '#9fe7ff', trim: '#3a3020', atk: 0.21, crit: 0.07, lore: 'Disegnato dal cartografo, montato dal fabbro, temuto da tutti.', from: { kind: 'negozio', price: 1100, fame: 8 } },
  { id: 'globo-ambra', name: 'Globo d’ambra', cls: 'dardo', look: 'globo', rarity: 'epica', glow: '#ffc94a', trim: '#6a4a10', atk: 0.21, rate: 0.09, lore: 'Dentro c’è un insetto di mille anni fa. Ogni tanto si muove.', from: { kind: 'negozio', price: 1100, fame: 8 } },
  // ───── posti segreti (settima mappa) ─────
  { id: 'lama-cascata', name: 'Lama della cascata', cls: 'mischia', look: 'katana', rarity: 'epica', glow: '#8fe8ff', trim: '#3a6a8a', atk: 0.24, rate: 0.1, slow: 0.15, lore: 'Lasciata ad asciugare dietro l’acqua da qualcuno che non è più tornato.', from: { kind: 'segreto', place: 'grotta-cascata' } },
  { id: 'bastone-eremita', name: 'Bastone dell’eremita', cls: 'dardo', look: 'bastone-vento', rarity: 'epica', glow: '#ffcf8a', trim: '#5a4a3a', atk: 0.25, hp: 0.12, rate: 0.06, lore: 'Nodoso, storto, saggio. Sa di fumo e di pazienza.', from: { kind: 'segreto', place: 'eremita' } },
  { id: 'sciabola-nebbie', name: 'Sciabola delle nebbie', cls: 'mischia', look: 'katana', rarity: 'leggendaria', glow: '#9ff0e4', trim: '#c8a040', atk: 0.33, rate: 0.1, crit: 0.08, lore: 'Il capitano la piantò nella terra dell’isola e non la riprese più. La lama è sempre umida di nebbia.', from: { kind: 'segreto', place: 'Isola Senza Nome' } },
  { id: 'arco-lunare', name: 'Arco lunare', cls: 'freccia', look: 'arco', rarity: 'leggendaria', glow: '#d8e4ff', trim: '#8a7ad8', atk: 0.34, crit: 0.1, rate: 0.08, lore: 'Si tende solo sotto la luna o la pioggia. Le frecce lasciano una scia d’argento.', from: { kind: 'segreto', place: 'cerchio-lunare' } },
  // ───── avamposti alleati (si comprano solo lì) ─────
  ...ARMI_AVAMPOSTI,
];

export const ARMA_BY_ID: Record<string, ArmaDef> = Object.fromEntries(ARMI.map((a) => [a.id, a]));

/** Armi dei forzieri di una regione, nell'ordine in cui si trovano. */
export function chestPool(region: RegionId): ArmaDef[] {
  return ARMI.filter((a) => a.from.kind === 'forziere' && a.from.region === region);
}

export function bossWeapon(boss: string): ArmaDef | undefined {
  return ARMI.find((a) => a.from.kind === 'boss' && a.from.boss === boss);
}

/** Applica l'arma alle statistiche di un eroe. */
export function withWeapon(s: Stats, a: ArmaDef | undefined): Stats {
  if (!a) return s;
  return {
    ...s,
    hp: Math.round(s.hp * (1 + (a.hp ?? 0))),
    atk: Math.round(s.atk * (1 + a.atk)),
    rate: s.rate * (1 + (a.rate ?? 0)),
    crit: Math.min(0.6, s.crit + (a.crit ?? 0)),
  };
}

const ELEM_SHORT = { fuoco: 'Fuoco: i colpi bruciano', ghiaccio: 'Ghiaccio: i colpi rallentano, il finale congela', fulmine: 'Fulmine: il colpo rimbalza su altri due nemici', veleno: 'Veleno: i colpi avvelenano, il veleno si accumula' } as const;

/** Righe brevi coi bonus, per le schede. */
export function weaponPerks(a: ArmaDef): string[] {
  const p = [`Attacco +${Math.round(a.atk * 100)}%`];
  if (a.hp) p.push(`Vita +${Math.round(a.hp * 100)}%`);
  if (a.rate) p.push(`Velocità d’attacco +${Math.round(a.rate * 100)}%`);
  if (a.crit) p.push(`Critico +${Math.round(a.crit * 100)}%`);
  if (a.lifesteal) p.push(`Furto di vita ${Math.round(a.lifesteal * 100)}%`);
  if (a.burn) p.push('I colpi incendiano');
  if (a.slow) p.push(`I colpi rallentano del ${Math.round(a.slow * 100)}%`);
  if (a.dono) p.push(`${DONI[a.dono].name}: ${DONI[a.dono].desc}`);
  const el = a.forge?.el;
  if (el) p.push(ELEM_SHORT[el]);
  return p;
}

/** Punteggio grezzo per confrontare due armi. */
export function weaponScore(a: ArmaDef | undefined): number {
  if (!a) return 0;
  return a.atk + (a.hp ?? 0) * 0.6 + (a.rate ?? 0) * 0.9 + (a.crit ?? 0) * 1.2 + (a.lifesteal ?? 0) * 1.5 + (a.burn ? 0.06 : 0) + (a.slow ?? 0) * 0.2 + (a.dono ? 0.06 : 0) + (a.forge?.el ? 0.06 : 0);
}
