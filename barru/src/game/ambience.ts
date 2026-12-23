// Suoni dell'ambiente: quanto si sente ogni strato (grilli, gufi, uccelli, vento, rane, acqua, fuoco,
// voci del villaggio, il martello del fabbro, pioggia) a seconda di dove sei, dell'ora, della
// stagione e del tempo. Solo numeri da 0 a 1: il suono vero lo fa `audio.ts`.
import type { RegionId } from './overworld';
import type { SeasonId } from './calendar';

export interface AmbienceIn {
  region: RegionId | null;
  /** luce del giorno 0-1 */
  daylight: number;
  /** ora dell'orologio 0-1 (0 = mezzanotte) */
  phase: number;
  weather: string;
  season: SeasonId;
  /** vicinanza all'acqua, al fuoco, alla piazza e alla fucina (0 lontano, 1 addosso) */
  water: number;
  fire: number;
  village: number;
  smithy: number;
  /** il fabbro è al lavoro */
  smithAtWork: boolean;
  /** giorno di festa: in piazza c'è più gente */
  festa: boolean;
  /** dentro casa o in un edificio */
  indoors: boolean;
}

export interface AmbienceMix {
  crickets: number;
  owls: number;
  birds: number;
  wind: number;
  frogs: number;
  water: number;
  fire: number;
  murmur: number;
  smith: number;
  rain: number;
}

export const SILENCE: AmbienceMix = { crickets: 0, owls: 0, birds: 0, wind: 0, frogs: 0, water: 0, fire: 0, murmur: 0, smith: 0, rain: 0 };

const clamp = (v: number) => Math.max(0, Math.min(1, v));

/** Il mix degli strati d'ambiente in questo momento. */
export function ambienceMix(i: AmbienceIn): AmbienceMix {
  if (i.indoors) return { ...SILENCE, fire: clamp(i.fire) * 0.7 };
  const r = i.region ?? 'prati';
  const night = clamp(1 - i.daylight);
  const wet = i.weather === 'pioggia' ? 0.75 : i.weather === 'temporale' ? 1 : 0;
  const storm = i.weather === 'tormenta' || i.weather === 'sabbia' ? 1 : i.weather === 'neve' ? 0.45 : i.weather === 'temporale' ? 0.6 : 0;
  const cold = i.season === 'inverno';
  const green = r === 'villaggio' || r === 'prati' || r === 'bosco' || r === 'palude' || r === 'cimitero' || r === 'selva';
  // mattino: il picco degli uccelli è all'alba (6-9), poi restano più radi
  const p = i.phase;
  const dawn = p > 0.22 && p < 0.42 ? 1 - Math.abs(p - 0.29) / 0.13 : 0;
  const crickets = green && !cold ? night * (i.season === 'estate' ? 1 : i.season === 'autunno' ? 0.55 : 0.75) * (1 - wet) * (r === 'cimitero' ? 0.5 : 1) : 0;
  const owlBase = r === 'bosco' ? 1 : r === 'cimitero' ? 0.85 : r === 'prati' || r === 'villaggio' ? 0.45 : r === 'palude' ? 0.5 : 0;
  const owls = owlBase * clamp(night * 1.4 - 0.4) * (1 - wet * 0.7);
  const birdBase = r === 'bosco' ? 1 : r === 'prati' || r === 'villaggio' ? 0.8 : r === 'palude' ? 0.35 : r === 'selva' ? 0.5 : r === 'cimitero' ? 0.15 : 0;
  const birds = birdBase * clamp(0.3 * i.daylight + dawn * 0.9) * (cold ? 0.35 : 1) * (1 - wet * 0.8);
  const windBase = r === 'cenere' ? 0.75 : r === 'gelo' ? 0.85 : r === 'dune' ? 0.7 : r === 'cimitero' ? 0.3 : r === 'prati' ? 0.2 : 0.12;
  const wind = clamp(Math.max(windBase, storm) + (cold && green ? 0.15 : 0));
  const frogBase = r === 'palude' ? 1 : r === 'selva' ? 0.5 : 0;
  const frogs = r === 'mare' ? 0 : clamp(frogBase * (0.45 + night * 0.55) + i.water * night * (cold ? 0 : 0.35)) * (cold ? 0.3 : 1);
  // la piazza: voci di giorno e la sera (fino alle 22), molte di più alla festa
  const awake = p > 0.27 && p < 0.92 ? 1 : 0.15;
  const murmur = clamp(i.village * awake * (i.festa ? 1 : 0.6) * (1 - wet * 0.5));
  const smith = i.smithAtWork ? clamp(i.smithy) * (1 - night * 0.8) : 0;
  return {
    crickets: clamp(crickets),
    owls: clamp(owls),
    birds: clamp(birds),
    wind,
    frogs,
    water: clamp(i.water) * (cold && green ? 0.5 : 1),
    fire: clamp(i.fire),
    murmur,
    smith,
    rain: wet,
  };
}

/** Vicinanza 0-1 da una distanza in caselle: 1 entro `near`, 0 oltre `far`. */
export function closeness(dist: number, near: number, far: number): number {
  if (dist <= near) return 1;
  if (dist >= far) return 0;
  const t = (dist - near) / (far - near);
  return (1 - t) * (1 - t);
}
