// Le quaranta armi di Barrù: 20 dagli armaioli (si sbloccano salendo di livello), 10 dalle
// missioni, 5 dai boss e 5 nascoste nel mondo. Solo dati.
import type { ArmaDef } from '../game/weapons';
import type { Rarity, Weapon } from '../game/heroes';
import type { Sagoma } from '../game/armi-avamposti';
import type { RegionId } from '../game/overworld';

type R = Rarity;
const PREZZO: Record<R, number> = { comune: 70, rara: 210, epica: 560, leggendaria: 1500 };
type Altro = Partial<Pick<ArmaDef, 'hp' | 'rate' | 'crit' | 'lifesteal' | 'burn' | 'slow' | 'dono'>> & { sagoma?: Sagoma };
const a = (id: string, name: string, look: Weapon, rarity: R, glow: string, trim: string, atk: number, extra: Altro, lore: string, from: ArmaDef['from']): ArmaDef => ({ id, name, cls: 'mischia', look, rarity, glow, trim, atk, ...extra, lore, from });
/** senza paese: la vendono tutti gli armaioli; col paese: solo lì */
const bottega = (r: R, liv: number, paese?: RegionId): ArmaDef['from'] => ({ kind: 'negozio', price: Math.round((PREZZO[r] * (1 + liv * 0.09)) / 5) * 5, fame: liv, ...(paese ? { paese } : {}) });
const premio = (quest: string): ArmaDef['from'] => ({ kind: 'missione', quest });
const boss = (b: string): ArmaDef['from'] => ({ kind: 'boss', boss: b });
const segreto = (place: string): ArmaDef['from'] => ({ kind: 'segreto', place });

export const ARMI_BARRU: ArmaDef[] = [
  // ───── 20 dagli armaioli: otto universali… ─────
  a('mazza-pastore', 'Mazza del pastore', 'mazza-sacra', 'comune', '#d8c090', '#6a4a2a', 0.06, { rate: 0.05 }, 'Convince le pecore. Con i lupi serve insistere.', bottega('comune', 1)),
  a('ascia-legna', 'Ascia da legna', 'ascia', 'comune', '#e0d0b0', '#7a5030', 0.08, {}, 'Ha tagliato più ceppi che nemici. Per ora.', bottega('comune', 1)),
  a('badile-buono', 'Badile buono', 'lancia', 'comune', '#d0c8b8', '#6a5a48', 0.09, { sagoma: 'badile', hp: 0.03 }, '«Buono» è il nome, non un giudizio.', bottega('comune', 2)),
  a('spada-leva', 'Spada della leva', 'spada-scudo', 'comune', '#c8d0d8', '#5a5a60', 0.1, { hp: 0.05 }, 'Ne hanno fatte trecento uguali, in una settimana.', bottega('comune', 3)),
  a('martello-ferraio', 'Martello del ferraio', 'martello', 'rara', '#ffb878', '#7a4a2a', 0.14, { crit: 0.03 }, 'Il ferro ci ha lasciato sopra la sua voce.', bottega('rara', 4)),
  a('bipenne-boschi', 'Bipenne dei boschi', 'ascia', 'rara', '#a8e080', '#4a6a34', 0.17, { sagoma: 'bipenne', crit: 0.04 }, 'Due lame: una per l’andata, una per il ritorno.', bottega('rara', 6)),
  a('alabarda-guardia', 'Alabarda della guardia', 'falce', 'epica', '#ffe28a', '#7a5a44', 0.23, { sagoma: 'alabarda', dono: 'guardia' }, 'Chi la porta non arretra: è troppo lunga per girarsi.', bottega('epica', 10)),
  a('ancora-torrente', 'Ancora del torrente', 'martello', 'epica', '#6ad0e8', '#4a6a78', 0.27, { sagoma: 'ancora', hp: 0.08, dono: 'marea' }, 'Nessuno sa che barca reggesse, in un torrente alto un palmo.', bottega('epica', 14)),
  // ───── …e dodici che si trovano solo in un paese ─────
  a('mattarello-tollo', 'Mattarello di Tollo', 'mazza-sacra', 'comune', '#f0dcb0', '#a87a48', 0.08, { rate: 0.1 }, 'Sa di farina e di minacce di nonna.', bottega('comune', 2, 'tollo')),
  a('roncola-tollo', 'Roncola del vignaiolo', 'ascia', 'rara', '#b8708a', '#5a3a2a', 0.15, { sagoma: 'roncola', dono: 'radici' }, 'Taglia i tralci. Sotto Tollo la terra ricorda, e risponde.', bottega('rara', 5, 'tollo')),
  a('correggiato-mulini', 'Correggiato dei Mulini', 'mazza-sacra', 'rara', '#ffd76a', '#b8863a', 0.15, { sagoma: 'correggiato', dono: 'mietitura' }, 'Batte il grano e chi se lo mangia.', bottega('rara', 4, 'mulini')),
  a('forca-raccolto', 'Forca del raccolto', 'lancia', 'rara', '#ffe090', '#8a6a3a', 0.16, { rate: 0.06, crit: 0.03 }, 'Trovata piantata in un covone, col covone che tremava.', bottega('rara', 6, 'valchiara')),
  a('remo-dario', 'Remo del traghettatore', 'falce', 'rara', '#a8d8e8', '#6a5038', 0.17, { sagoma: 'remo', slow: 0.2 }, 'Il primo colpo spinge via. Il secondo non serve.', bottega('rara', 6, 'cadelponte')),
  a('sega-ponte', 'Sega del carpentiere', 'katana', 'epica', '#f0c080', '#8a8f98', 0.22, { sagoma: 'sega', dono: 'schegge' }, 'Ha fatto il ponte. Può anche disfarlo.', bottega('epica', 9, 'cadelponte')),
  a('spadone-reale', 'Spadone dell’armeria reale', 'katana', 'epica', '#ffe9a8', '#c9a227', 0.25, { crit: 0.07 }, 'Lucidato ogni mattina. Usato mai.', bottega('epica', 11, 'villaggio')),
  a('mazza-corona', 'Mazza della corona', 'mazza-sacra', 'leggendaria', '#fff0b0', '#e8b83a', 0.34, { hp: 0.12, dono: 'guardia' }, 'Il Re la presta a chi gli restituisce il sonno.', bottega('leggendaria', 18, 'villaggio')),
  a('falce-camposanto', 'Falce del camposanto', 'falce', 'epica', '#d8c8ff', '#5a5470', 0.24, { lifesteal: 0.06 }, 'Taglia solo l’erba fra le tombe. Di solito.', bottega('epica', 11, 'santacroce')),
  a('piccone-brace', 'Piccone di brace', 'martello', 'epica', '#ff7a2a', '#5a3a2a', 0.26, { sagoma: 'piccone', burn: true }, 'Cenzo l’ha tirato fuori da un camino ancora acceso.', bottega('epica', 13, 'borgobrace')),
  a('pugnali-nebbia', 'Pugnali di nebbia', 'pugnali', 'leggendaria', '#cfe4f0', '#6a7a88', 0.3, { rate: 0.16, crit: 0.08 }, 'Ombretta giura di non sapere da dove vengano. Nemmeno lei.', bottega('leggendaria', 16, 'fontescura')),
  a('khopesh-ombretta', 'Lama storta di Ombretta', 'katana', 'leggendaria', '#b8a8ff', '#4a4470', 0.36, { sagoma: 'khopesh', lifesteal: 0.05, dono: 'miraggio' }, 'Costa molto perché non vuole essere venduta.', bottega('leggendaria', 20, 'fontescura')),

  // ───── 10 dalle missioni ─────
  a('martello-tollo', 'Martello di Tollo', 'martello', 'rara', '#ffcf7a', '#8a5a2a', 0.13, { hp: 0.06 }, 'Il tuo primo martello, rifatto da Agata. Sul manico c’è ancora il tuo nome, con la U girata.', premio('primo-ferro')),
  a('padella-berta', 'Padella di Berta', 'padella', 'rara', '#ffb060', '#3a3632', 0.13, { rate: 0.12 }, 'Ha cresciuto un paese intero. Suona come una campana.', premio('una-mano')),
  a('ramo-quercia', 'Ramo dei Giuramenti', 'mazza-sacra', 'rara', '#9fe07a', '#5a4a2a', 0.18, { dono: 'radici', hp: 0.05 }, 'Caduto da solo, la notte in cui un giuramento si è rotto.', premio('nomi')),
  a('chiave-mugnaio', 'Chiave del mulino', 'chiave', 'rara', '#ffe28a', '#8a8f98', 0.17, { crit: 0.05 }, 'Apre la chiusa, stringe i bulloni, chiude le discussioni.', premio('mulino')),
  a('lancia-lucia', 'Lancia della vedetta', 'lancia', 'epica', '#ff9a8a', '#a84a4a', 0.22, { rate: 0.08 }, 'Un manico di scopa e una punta vera. Lucia ci ha legato un nastro.', premio('ponte')),
  a('spada-maestro', 'Spada del maestro', 'spada-scudo', 'epica', '#f0f4ff', '#a8b0c0', 0.26, { crit: 0.08, hp: 0.05 }, 'Giurò di fermarti con questa. Poi te l’ha lasciata.', premio('maestro')),
  a('artigli-ares', 'Artigli di brace', 'pugni', 'epica', '#ffb347', '#8a3a1a', 0.27, { burn: true, rate: 0.12 }, 'Guanti fatti con le unghie perse da Ares. Lui ti guarda ancora storto.', premio('cenere')),
  a('badile-fossa', 'Badile di Fra Mauro', 'lancia', 'epica', '#d8c8ff', '#8a86a8', 0.24, { sagoma: 'badile', dono: 'veglia' }, 'Ha chiuso una fossa che non doveva essere aperta.', premio('fossa')),
  a('bastone-re', 'Scettro spezzato del Re', 'mazza-sacra', 'leggendaria', '#ffe28a', '#c9a227', 0.32, { dono: 'corrente', rate: 0.06 }, 'Aldobrando l’ha rotto sul ginocchio il giorno in cui ha capito.', premio('casa')),
  a('martello-nome', 'Martello col tuo nome', 'martello', 'leggendaria', '#cfe4f0', '#e8d8a0', 0.42, { hp: 0.12, crit: 0.08, lifesteal: 0.05 }, 'Nella nebbia pesa come una casa. Con il tuo nome sopra, pesa giusto.', premio('nome')),

  // ───── 5 dai boss in giro per il mondo ─────
  a('chiavi-granaio', 'Mazzo del granaio', 'chiave', 'epica', '#ffd166', '#8a6a2a', 0.2, { rate: 0.1, dono: 'mietitura' }, 'Le chiavi che il Re dei Ratti non ha mai smesso di stringere.', boss('boss-ratto')),
  a('lama-ossa', 'Lama del Cavaliere', 'spada-scudo', 'epica', '#e8e0d0', '#6a040f', 0.26, { hp: 0.1, lifesteal: 0.05 }, 'Fredda in mano, anche ad agosto.', boss('boss-cavaliere')),
  a('cuore-lava', 'Maglio del Cuore di Lava', 'martello', 'leggendaria', '#ff6b1a', '#3d2b1f', 0.35, { burn: true, dono: 'brace' }, 'Batte. Piano, ma batte.', boss('boss-golem')),
  a('dente-grumolo', 'Clava di Grumolo', 'ascia', 'epica', '#d8e88a', '#4f6a4a', 0.25, { sagoma: 'bipenne', slow: 0.25 }, 'Era il suo stuzzicadenti.', boss('boss-troll')),
  a('zampa-regina', 'Zampa della Regina', 'falce', 'epica', '#ff4a8a', '#2b1d2f', 0.28, { slow: 0.25, dono: 'spore' }, 'Si piega ancora, se la guardi abbastanza a lungo.', boss('boss-ragno')),

  // ───── 5 segrete, da scoprire esplorando ─────
  a('katana-stagno', 'Lama dello stagno', 'katana', 'epica', '#8fe8ff', '#3a6a8a', 0.25, { rate: 0.1, slow: 0.15 }, 'Qualcuno l’ha buttata nell’acqua perché non voleva più usarla.', segreto('sasso-stagno')),
  a('ombrello', 'Ombrello di Donna Elvira', 'lancia', 'rara', '#c86aa8', '#5a2a4a', 0.2, { hp: 0.15 }, 'Ha fermato grandine, pretendenti e un orco.', segreto('altalena')),
  a('campana-muta', 'Campana muta', 'mazza-sacra', 'epica', '#e0d0ff', '#d8a84a', 0.27, { sagoma: 'campana', dono: 'gelata' }, 'Suona solo per chi non torna.', segreto('campanile')),
  a('falce-luna', 'Falce di luna', 'falce', 'leggendaria', '#d8e4ff', '#8a7ad8', 0.36, { crit: 0.12, rate: 0.06 }, 'Cresce e cala. Oggi, a quanto pare, è piena.', segreto('cerchio-funghi')),
  a('fenicottero', 'Fenicottero di plastica', 'martello', 'leggendaria', '#ff6ab0', '#ff9acb', 0.3, { rate: 0.2, sagoma: 'fenicottero', dono: 'fatuo' }, 'Rosa. Vuoto. Imbattibile. Nessuno a Pietranera sa cosa sia la plastica.', segreto('fenicottero')),
];

/** Le armi che un paese vende: quelle di tutti e le sue. */
export const armiDi = (paese: string) => ARMI_BARRU.filter((q) => q.from.kind === 'negozio' && (!q.from.paese || q.from.paese === paese));
export const armaDiMissione = (quest: string) => ARMI_BARRU.find((q) => q.from.kind === 'missione' && q.from.quest === quest);
export const armaSegreta = (place: string) => ARMI_BARRU.find((q) => q.from.kind === 'segreto' && q.from.place === place);
