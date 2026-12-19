// Armi da trovare nelle Terre di Pietranera: nei forzieri di ogni regione, lasciate dai boss
// o piantate su altari nascosti. Ogni arma va bene per una classe d'eroi (mischia, tiro, magia),
// cambia le statistiche di chi la impugna e si vede nella sua mano.
import type { AttackKind, Rarity, Stats, Weapon } from './heroes';
import type { RegionId } from './overworld';

export interface ArmaDef {
  id: string;
  name: string;
  cls: AttackKind;
  /** modello 3D usato in mano all'eroe */
  look: Weapon;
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
  lore: string;
  /** dove si trova */
  from: { kind: 'forziere'; region: RegionId } | { kind: 'boss'; boss: string } | { kind: 'altare'; landmark: string } | { kind: 'negozio'; price: number; fame: number };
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
  // ───── Lasciate dai boss ─────
  { id: 'mannaia-re-ratto', name: 'Mannaia del Re Ratto', cls: 'mischia', look: 'padella', rarity: 'epica', glow: '#ffd166', trim: '#8a6a20', atk: 0.22, lifesteal: 0.08, rate: 0.08, lore: 'Unta, dentata, regale.', from: { kind: 'boss', boss: 'boss-ratto' } },
  { id: 'arco-seta', name: 'Arco di Seta', cls: 'freccia', look: 'arco', rarity: 'leggendaria', glow: '#ff4a8a', trim: '#2b1d2f', atk: 0.3, slow: 0.35, rate: 0.1, lore: 'La corda è un filo della Regina: non si spezza mai.', from: { kind: 'boss', boss: 'boss-ragno' } },
  { id: 'spadone-ossa', name: 'Spadone d’Ossa', cls: 'mischia', look: 'spada-scudo', rarity: 'leggendaria', glow: '#ff4d4d', trim: '#d8d2c2', atk: 0.3, hp: 0.15, crit: 0.05, lore: 'Lama e scudo del Cavaliere, ancora caldi della sua rabbia.', from: { kind: 'boss', boss: 'boss-cavaliere' } },
  { id: 'cuore-lava', name: 'Nucleo di magma', cls: 'dardo', look: 'globo', rarity: 'leggendaria', glow: '#ff6b00', trim: '#3d2b1f', atk: 0.32, burn: true, crit: 0.06, lore: 'Batte ancora. Piano, ma batte.', from: { kind: 'boss', boss: 'boss-golem' } },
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

/** Righe brevi coi bonus, per le schede. */
export function weaponPerks(a: ArmaDef): string[] {
  const p = [`Attacco +${Math.round(a.atk * 100)}%`];
  if (a.hp) p.push(`Vita +${Math.round(a.hp * 100)}%`);
  if (a.rate) p.push(`Velocità d’attacco +${Math.round(a.rate * 100)}%`);
  if (a.crit) p.push(`Critico +${Math.round(a.crit * 100)}%`);
  if (a.lifesteal) p.push(`Furto di vita ${Math.round(a.lifesteal * 100)}%`);
  if (a.burn) p.push('I colpi incendiano');
  if (a.slow) p.push(`I colpi rallentano del ${Math.round(a.slow * 100)}%`);
  return p;
}

/** Punteggio grezzo per confrontare due armi. */
export function weaponScore(a: ArmaDef | undefined): number {
  if (!a) return 0;
  return a.atk + (a.hp ?? 0) * 0.6 + (a.rate ?? 0) * 0.9 + (a.crit ?? 0) * 1.2 + (a.lifesteal ?? 0) * 1.5 + (a.burn ? 0.06 : 0) + (a.slow ?? 0) * 0.2;
}
