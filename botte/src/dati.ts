/** Regole e numeri del gioco: niente grafica qui dentro, così si provano da soli. */

export type IdSostanza = 'whisky' | 'sigaretta' | 'polvere' | 'canna' | 'funghi' | 'moka';
export interface Sostanza {
  id: IdSostanza; nome: string; verbo: string; effetto: string;
  /** quanto fa salire la botta (0-100): a 100 si vomita */
  botta: number; durata: number; cura: number; colore: string;
}
export const SOSTANZE: Sostanza[] = [
  { id: 'whisky', nome: 'Whisky', verbo: 'Bevi', effetto: 'Pugni più forti', botta: 20, durata: 13, cura: 14, colore: '#e8a03a' },
  { id: 'sigaretta', nome: 'Sigaretta', verbo: 'Fuma', effetto: 'Ti cura, il fumo li rallenta', botta: 8, durata: 10, cura: 5, colore: '#c9c1b2' },
  { id: 'polvere', nome: 'Polverina', verbo: 'Pippa', effetto: 'Il mondo va a metà velocità', botta: 32, durata: 9, cura: 0, colore: '#e9f6ff' },
  { id: 'canna', nome: 'Canna', verbo: 'Fuma', effetto: 'Gravità leggera, senti meno male', botta: 16, durata: 14, cura: 8, colore: '#86c65a' },
  { id: 'funghi', nome: 'Funghetti', verbo: 'Mangia', effetto: 'Mani giganti', botta: 26, durata: 13, cura: 6, colore: '#e2574c' },
  { id: 'moka', nome: 'Moka', verbo: 'Bevi', effetto: 'Pugni a raffica, smaltisci la botta', botta: -40, durata: 12, cura: 4, colore: '#b98d63' },
];
export const sostanza = (id: IdSostanza) => SOSTANZE.find((s) => s.id === id)!;
export const zaino = (n = 0): Record<IdSostanza, number> => ({ whisky: n, sigaretta: n, polvere: n, canna: n, funghi: n, moka: n });

/** `gente` sono i clienti dell'arcade: numeri e mosse arrivano dal tipo, in arcade.ts. */
export type Specie = 'fantasma' | 'ladro' | 'bigfoot' | 'alieno' | 'diavolo' | 'gente';
export type Mossa = 'artiglio' | 'carica' | 'schianto' | 'telecinesi' | 'sparo' | 'svanisci' | 'gravita' | 'lancia' | 'vortice';
export interface DatiNemico { nome: string; vita: number; danno: number; passo: number; massa: number; portata: number; mosse: [Mossa, number][]; volo: number }
/** `mosse`: mossa speciale e secondi di attesa fra un uso e l'altro. `volo`: quanto lontano parte col cazzotto carico. */
export const NEMICI: Record<Specie, DatiNemico> = {
  fantasma: { nome: 'La Signora', vita: 400, danno: 11, passo: 1.9, massa: 50, portata: 1.75, mosse: [['telecinesi', 7], ['svanisci', 9]], volo: 11 },
  ladro: { nome: 'I ladri', vita: 130, danno: 9, passo: 2.5, massa: 75, portata: 1.7, mosse: [['carica', 11]], volo: 10.5 },
  bigfoot: { nome: 'Bigfoot', vita: 640, danno: 18, passo: 2.1, massa: 190, portata: 2.3, mosse: [['carica', 8], ['schianto', 10], ['telecinesi', 12]], volo: 8 },
  alieno: { nome: 'I grigi', vita: 95, danno: 8, passo: 2.2, massa: 38, portata: 1.4, mosse: [['sparo', 3.4], ['gravita', 17]], volo: 13 },
  diavolo: { nome: 'Il Diavolo', vita: 950, danno: 17, passo: 2.4, massa: 95, portata: 2.2, mosse: [['sparo', 5], ['carica', 9], ['svanisci', 11], ['schianto', 13]], volo: 9.5 },
  gente: { nome: 'Clienti', vita: 46, danno: 6, passo: 2.3, massa: 72, portata: 1.55, mosse: [], volo: 10.5 },
};

export interface Notte { titolo: string; sotto: string; scritta: string; ondate: Specie[][] }
export const NOTTI: Notte[] = [
  { titolo: 'La Signora', sotto: 'È entrata un\u2019altra volta. Stasera però hai bevuto.', scritta: 'PAURA', ondate: [['fantasma']] },
  { titolo: 'I ladri', sotto: 'Hanno scelto la casa sbagliata.', scritta: 'TI VEDO', ondate: [['ladro', 'ladro'], ['ladro', 'ladro']] },
  { titolo: 'Bigfoot', sotto: 'Il bosco ha fame. Il muro non reggerà.', scritta: 'CORRI', ondate: [['bigfoot']] },
  { titolo: 'I grigi', sotto: 'Vogliono studiarti. Fagli vedere come funzioni.', scritta: 'SU SU SU', ondate: [['alieno', 'alieno', 'alieno'], ['alieno', 'alieno', 'alieno']] },
  { titolo: 'Il Diavolo', sotto: 'È venuto a riprendersi i vizi.', scritta: 'È MIO', ondate: [['diavolo']] },
];

/** Dopo la quinta notte: ospiti a caso, sempre di più. */
export function nottata(n: number, caso: () => number = Math.random): Notte {
  if (n < NOTTI.length) return NOTTI[n];
  const giro = n - NOTTI.length;
  const tutti: Specie[] = ['fantasma', 'ladro', 'bigfoot', 'alieno', 'diavolo'];
  const costo: Record<Specie, number> = { fantasma: 3, ladro: 1, bigfoot: 4, alieno: 1, diavolo: 5, gente: 1 };
  const ondate: Specie[][] = [];
  for (let o = 0; o < 2; o++) {
    let soldi = 5 + giro;
    const fila: Specie[] = [];
    while (soldi > 0 && fila.length < 4) {
      const ok = tutti.filter((s) => costo[s] <= soldi);
      const s = ok[Math.floor(caso() * ok.length) % ok.length];
      fila.push(s); soldi -= costo[s];
    }
    ondate.push(fila);
  }
  return { titolo: 'Condominio', sotto: 'Stanotte vengono tutti insieme.', scritta: 'ANCORA', ondate };
}
export const durezza = (n: number) => 1 + Math.max(0, n - NOTTI.length + 1) * 0.12;

export type IdVizio = 'nocche' | 'fegato' | 'pelle' | 'tasche' | 'braccia' | 'lancio' | 'cuore' | 'sete';
export const VIZI: { id: IdVizio; nome: string; testo: string }[] = [
  { id: 'nocche', nome: 'Nocche dure', testo: 'I pugni fanno il 20% di danno in più' },
  { id: 'fegato', nome: 'Fegato d\u2019acciaio', testo: 'Gli effetti durano il 40% in più' },
  { id: 'pelle', nome: 'Pelle spessa', testo: 'Prendi il 15% di danno in meno' },
  { id: 'tasche', nome: 'Tasche fonde', testo: 'Inizi la notte con due vizi in più' },
  { id: 'braccia', nome: 'Braccia lunghe', testo: 'Colpisci da più lontano' },
  { id: 'lancio', nome: 'Traslocatore', testo: 'I mobili lanciati fanno il 60% di danno in più' },
  { id: 'cuore', nome: 'Cuore grosso', testo: '25 punti vita in più' },
  { id: 'sete', nome: 'Sete di rissa', testo: 'Ogni cazzotto carico ti cura di 8' },
];
export const conta = (v: IdVizio[], id: IdVizio) => v.filter((x) => x === id).length;
export function treVizi(caso: () => number = Math.random) {
  const m = [...VIZI], r: typeof VIZI = [];
  while (r.length < 3) r.push(m.splice(Math.floor(caso() * m.length) % m.length, 1)[0]);
  return r;
}

export const PUGNO = 7, CAZZOTTO = 46;
export interface Forza { carico: boolean; whisky: boolean; funghi: boolean; vizi: IdVizio[] }
export function dannoPugno(f: Forza) {
  return (f.carico ? CAZZOTTO : PUGNO) * (f.whisky ? 1.5 : 1) * (f.funghi ? 1.25 : 1) * (1 + 0.2 * conta(f.vizi, 'nocche'));
}
export function dannoSubito(base: number, o: { canna: boolean; parata: boolean; vizi: IdVizio[] }) {
  return base * (o.canna ? 0.6 : 1) * (o.parata ? 0.2 : 1) * Math.pow(0.85, conta(o.vizi, 'pelle'));
}
/** Un mobile lanciato fa male in base a peso e velocità, con un tetto. */
export const dannoLancio = (massa: number, vel: number, vizi: IdVizio[]) =>
  Math.min(70, 6 + Math.sqrt(massa) * vel * 0.75) * (1 + 0.6 * conta(vizi, 'lancio'));
