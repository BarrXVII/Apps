// Le armi degli avamposti: due per ogni posto amico, vendute solo dal suo armaiolo. Ognuna ha una
// sagoma tutta sua (render/armi-avamposti.ts) e il dono della terra in cui è nata: un effetto che
// scatta ogni quattro colpi andati a segno, così si riconosce subito senza riempire lo schermo.
// Bilancio: attacco come i forzieri della stessa zona, mai sopra le leggendarie dei boss (c'è un test).
// Attenzione ai giri d'import: weapons.ts importa questo file, quindi di là si prendono solo i tipi.
import type { ArmaDef } from './weapons';
import type { AvampostoId } from './avamposti';

export type DonoId = 'mietitura' | 'radici' | 'fatuo' | 'veglia' | 'brace' | 'miraggio' | 'gelata' | 'spore' | 'marea' | 'guardia' | 'corrente' | 'schegge';

/** ogni quanti colpi a segno scatta il dono */
export const DONO_COLPI = 4;

export const DONI: Record<DonoId, { name: string; desc: string; color: string }> = {
  mietitura: { name: 'Mietitura', desc: 'ogni 4 colpi una falciata di spighe prende tutti quelli attorno', color: '#ffd76a' },
  radici: { name: 'Radici', desc: 'ogni 4 colpi le radici fermano il nemico per un attimo', color: '#8fd060' },
  fatuo: { name: 'Fuoco fatuo', desc: 'ogni 4 colpi una fiammella salta su altri due nemici', color: '#b8f07a' },
  veglia: { name: 'Veglia', desc: 'ogni 4 colpi un’anima quieta cura un po’ chi la impugna', color: '#e8dcff' },
  brace: { name: 'Brace viva', desc: 'ogni 4 colpi uno scoppio di brace incendia chi sta vicino', color: '#ff7a2a' },
  miraggio: { name: 'Miraggio', desc: 'ogni 4 colpi si corre e si colpisce più svelti per 3 secondi', color: '#ffe0a0' },
  gelata: { name: 'Gelata', desc: 'ogni 4 colpi il nemico resta congelato per un attimo', color: '#a8e4ff' },
  spore: { name: 'Nuvola di spore', desc: 'ogni 4 colpi una nuvola avvelena i nemici attorno', color: '#d08aff' },
  marea: { name: 'Marea', desc: 'ogni 4 colpi un’onda spinge via e rallenta i nemici', color: '#6ad0e8' },
  guardia: { name: 'Guardia del valico', desc: 'ogni 4 colpi un piccolo scudo protegge chi la impugna', color: '#ffe28a' },
  corrente: { name: 'Corrente', desc: 'ogni 4 colpi la corrente ridà fiato per correre e schivare', color: '#7ff0d0' },
  schegge: { name: 'Schegge', desc: 'ogni 4 colpi il colpo si spacca in schegge e fa più male', color: '#f0c080' },
};

/** Il nome del modello: uno per arma. */
export type Sagoma =
  | 'fenicottero' | 'correggiato' | 'fionda' | 'roncola' | 'arco-corna' | 'remo' | 'lanterna' | 'badile' | 'campana'
  | 'piccone' | 'turibolo' | 'khopesh' | 'cerbottana' | 'bipenne' | 'arco-zanne' | 'cappello' | 'balestra-spore'
  | 'ancora' | 'arpione' | 'alabarda' | 'corno' | 'conchiglia' | 'arco-canna' | 'sega' | 'totem';

const av = (posto: AvampostoId, price: number, fame: number) => ({ kind: 'avamposto', posto, price, fame }) as const;

export const ARMI_AVAMPOSTI: ArmaDef[] = [
  // ───── Avamposto delle Spighe (prati) ─────
  { id: 'correggiato-spighe', name: 'Correggiato di Oreste', cls: 'mischia', look: 'mazza-sacra', sagoma: 'correggiato', rarity: 'rara', glow: '#ffd76a', trim: '#b8863a', atk: 0.12, hp: 0.05, dono: 'mietitura', lore: 'Due bastoni e una catena: il grano lo conosce, i lupi stanno imparando.', from: av('prati', 420, 1) },
  { id: 'fionda-spighe', name: 'Fionda dello spaventapasseri', cls: 'freccia', look: 'arco', sagoma: 'fionda', rarity: 'rara', glow: '#ffd76a', trim: '#7a9a3a', atk: 0.12, rate: 0.06, dono: 'mietitura', lore: 'Le cornacchie dei prati la chiamano per nome.', from: av('prati', 420, 1) },
  // ───── Avamposto dei Tronchi (bosco) ─────
  { id: 'arco-corna', name: 'Arco di corna di cervo', cls: 'freccia', look: 'arco', sagoma: 'arco-corna', rarity: 'rara', glow: '#a8e070', trim: '#d8c8a0', atk: 0.15, crit: 0.03, dono: 'radici', lore: 'Il cervo le ha lasciate da solo, a primavera. Ilaria ha detto grazie.', from: av('bosco', 560, 2) },
  { id: 'roncola-quercia', name: 'Roncola di quercia vecchia', cls: 'mischia', look: 'ascia', sagoma: 'roncola', rarity: 'rara', glow: '#8fd060', trim: '#5a7a3a', atk: 0.15, hp: 0.05, dono: 'radici', lore: 'Dal manico spunta ancora una foglia. Tagliarla porta sfortuna.', from: av('bosco', 560, 2) },
  // ───── Avamposto delle Lanterne (palude) ─────
  { id: 'lanterna-fatua', name: 'Lanterna del fuoco fatuo', cls: 'dardo', look: 'bastone-vento', sagoma: 'lanterna', rarity: 'rara', glow: '#c0ff7a', trim: '#6a5a3a', atk: 0.16, rate: 0.04, dono: 'fatuo', lore: 'Dentro non c’è olio. Quinto dice di non chiedere cosa c’è.', from: av('palude', 680, 3) },
  { id: 'remo-chiodato', name: 'Remo chiodato', cls: 'mischia', look: 'falce', sagoma: 'remo', rarity: 'rara', glow: '#b8f07a', trim: '#8a8f98', atk: 0.16, hp: 0.06, dono: 'fatuo', lore: 'Era un remo normale, finché la palude non ha cominciato a mordere.', from: av('palude', 680, 3) },
  // ───── Avamposto dei Boscaioli (sud-ovest) ─────
  { id: 'sega-delfino', name: 'Sega dentata di Delfino', cls: 'mischia', look: 'katana', sagoma: 'sega', rarity: 'rara', glow: '#f0c080', trim: '#c8483a', atk: 0.17, crit: 0.03, dono: 'schegge', lore: 'Canta. Stonata, ma canta.', from: av('sudovest', 740, 3) },
  { id: 'totem-ersilia', name: 'Totem intagliato di Ersilia', cls: 'dardo', look: 'bastone-fiori', sagoma: 'totem', rarity: 'rara', glow: '#ffc070', trim: '#5a9a7a', atk: 0.17, hp: 0.06, dono: 'schegge', lore: 'Lupo, gufo, orso. L’orso è quello che ride.', from: av('sudovest', 740, 3) },
  // ───── Porto di Nerina ─────
  { id: 'ancora-salvo', name: 'Ancora di Salvo', cls: 'mischia', look: 'martello', sagoma: 'ancora', rarity: 'rara', glow: '#6ad0e8', trim: '#c8483a', atk: 0.18, hp: 0.06, dono: 'marea', lore: 'Teneva ferma una barca. Adesso tiene fermi gli altri.', from: av('porto', 820, 4) },
  { id: 'arpione-molla', name: 'Arpione a molla', cls: 'freccia', look: 'balestra', sagoma: 'arpione', rarity: 'rara', glow: '#7fe0f0', trim: '#c8a050', atk: 0.18, crit: 0.03, dono: 'marea', lore: 'Pensato per i tonni. I tonni hanno fatto reclamo.', from: av('porto', 820, 4) },
  // ───── Avamposto della Veglia (cimitero) ─────
  { id: 'campana-veglia', name: 'Campana della veglia', cls: 'dardo', look: 'scettro-ossa', sagoma: 'campana', rarity: 'epica', glow: '#e0d0ff', trim: '#d8a84a', atk: 0.21, rate: 0.04, dono: 'veglia', lore: 'Un rintocco, e chi dorme sotto si gira dall’altra parte.', from: av('cimitero', 1200, 6) },
  { id: 'badile-becchino', name: 'Badile del becchino', cls: 'mischia', look: 'lancia', sagoma: 'badile', rarity: 'epica', glow: '#d8c8ff', trim: '#8a86a8', atk: 0.21, hp: 0.06, dono: 'veglia', lore: 'Ha seppellito più mostri che cristiani. Mafalda tiene il conto.', from: av('cimitero', 1200, 6) },
  // ───── Avamposto del Valico ─────
  { id: 'alabarda-valico', name: 'Alabarda del valico', cls: 'mischia', look: 'falce', sagoma: 'alabarda', rarity: 'epica', glow: '#ffe28a', trim: '#7a5a44', atk: 0.22, hp: 0.06, dono: 'guardia', lore: 'Vent’anni di guardia senza un graffio. Sull’alabarda.', from: av('valico', 1300, 6) },
  { id: 'corno-ruggero', name: 'Corno da guerra di Ruggero', cls: 'dardo', look: 'globo', sagoma: 'corno', rarity: 'epica', glow: '#ffdca0', trim: '#c8a040', atk: 0.22, hp: 0.05, dono: 'guardia', lore: 'Una nota sola, sempre quella. Basta e avanza.', from: av('valico', 1300, 6) },
  // ───── Avamposto del Guado (sud-est) ─────
  { id: 'conchiglia-guado', name: 'Conchiglia dei mulinelli', cls: 'dardo', look: 'bastone-vento', sagoma: 'conchiglia', rarity: 'epica', glow: '#7ff0d0', trim: '#e8c8a0', atk: 0.23, rate: 0.04, dono: 'corrente', lore: 'All’orecchio si sente il guado. Se si insiste, risponde.', from: av('sudest', 1400, 7) },
  { id: 'arco-canna', name: 'Arco di canna legata', cls: 'freccia', look: 'arco', sagoma: 'arco-canna', rarity: 'epica', glow: '#9ff0c0', trim: '#4a7a74', atk: 0.23, rate: 0.04, dono: 'corrente', lore: 'Tre canne, uno spago e la pazienza di Amedeo.', from: av('sudest', 1400, 7) },
  // ───── Avamposto della Brace (cenere) ─────
  { id: 'piccone-basalto', name: 'Piccone di basalto', cls: 'mischia', look: 'martello', sagoma: 'piccone', rarity: 'epica', glow: '#ff7a2a', trim: '#5a3a2a', atk: 0.24, crit: 0.03, dono: 'brace', lore: 'La punta è roccia dei picchi: più picchia, più si scalda.', from: av('cenere', 1500, 8) },
  { id: 'turibolo-brace', name: 'Turibolo di brace', cls: 'dardo', look: 'scettro-ossa', sagoma: 'turibolo', rarity: 'epica', glow: '#ff9a3a', trim: '#8a4a2a', atk: 0.24, rate: 0.04, dono: 'brace', lore: 'Fa fumo, fa luce e fa scappare le zanzare. E il resto.', from: av('cenere', 1500, 8) },
  // ───── Avamposto dell’Oasi (dune) ─────
  { id: 'khopesh-oasi', name: 'Khopesh dell’oasi', cls: 'mischia', look: 'katana', sagoma: 'khopesh', rarity: 'epica', glow: '#ffe0a0', trim: '#3a8a8a', atk: 0.26, crit: 0.03, dono: 'miraggio', lore: 'Curva come la strada delle carovane: ci arriva sempre, ma di lato.', from: av('dune', 1750, 10) },
  { id: 'cerbottana-samir', name: 'Cerbottana di Samir', cls: 'freccia', look: 'balestra', sagoma: 'cerbottana', rarity: 'epica', glow: '#ffd080', trim: '#c84a48', atk: 0.26, rate: 0.04, dono: 'miraggio', lore: 'Un soffio, e il miraggio punge davvero.', from: av('dune', 1750, 10) },
  // ───── Avamposto del Focolare (gelo) ─────
  { id: 'arco-zanne', name: 'Arco di zanne', cls: 'freccia', look: 'arco', sagoma: 'arco-zanne', rarity: 'epica', glow: '#bfeaff', trim: '#5a7a9a', atk: 0.27, crit: 0.03, dono: 'gelata', lore: 'Zanne di tricheco, tendine di alce, mira di Astrid.', from: av('gelo', 1900, 11) },
  { id: 'bipenne-focolare', name: 'Bipenne del focolare', cls: 'mischia', look: 'ascia', sagoma: 'bipenne', rarity: 'epica', glow: '#a8e4ff', trim: '#d8e0e8', atk: 0.27, hp: 0.06, dono: 'gelata', lore: 'Un filo per la legna, uno per il resto. Non confonderli.', from: av('gelo', 1900, 11) },
  // ───── Avamposto delle Spore (selva) ─────
  { id: 'cappello-micol', name: 'Bastone cappello-viola', cls: 'dardo', look: 'bastone-fiori', sagoma: 'cappello', rarity: 'epica', glow: '#8af0d8', trim: '#a8486a', atk: 0.28, hp: 0.05, dono: 'spore', lore: 'La specie numero quattrocentotredici. Micol la presta malvolentieri.', from: av('selva', 2100, 12) },
  { id: 'balestra-spore', name: 'Balestra di micelio', cls: 'freccia', look: 'balestra', sagoma: 'balestra-spore', rarity: 'epica', glow: '#d08aff', trim: '#7a4a92', atk: 0.28, rate: 0.04, dono: 'spore', lore: 'Va annaffiata la sera. Folco se ne dimentica, lei no.', from: av('selva', 2100, 12) },
];
