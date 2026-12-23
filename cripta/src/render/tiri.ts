/**
 * I fogli pixelfx dell'attacco base: che cosa vola e che cosa scoppia sul bersaglio, un aspetto per eroe.
 * Un proiettile a foglio è un solo quadretto nel disegno unico di PixFx: costa meno dei vecchi aloni sovrapposti.
 * Chi non è in tabella tiene il suo modello (basicfx.ts) o l'impatto della sua scuola (SkillFx.basicHit).
 *   vesti(pixfx, p, gruppo, ritardo)   il proiettile p; null = usa il modello
 *   urta(pixfx, evento)                l'impatto; false = fallo alla vecchia maniera
 * Effetti: Copyright (c) 2026 Patch / Hugo Duprez, MIT.
 */
import type * as THREE from 'three';
import type { GameEvent, Projectile } from '../game/combat';
import type { PixFx, Tinta, Voce } from './pixelfx';

interface Volo {
  fx: string;
  tinta?: Tinta;
  scala?: number;
  /** altezza del cuore del disegno sopra la sua origine, in pixel dell'effetto: è lui che viaggia */
  cuore?: number;
  /** si gira verso dove va (i disegni con testa e coda) */
  gira?: boolean;
  /** tiene anche il modello 3D: il foglio gli fa da scia */
  modello?: boolean;
  /** coda lunga: passa dietro a chi l'ha lanciato */
  dietro?: boolean;
}
const VOLI: Record<string, Volo> = {
  // Dagna: il ferro arroventato lascia una coda di fuoco
  quadrello: { fx: 'fire/fireball', tinta: 'brace', gira: true, modello: true, scala: 0.6 },
  // Elios: frecce fatte d'alba
  alba: { fx: 'projectiles/arrow', tinta: 'sacro', gira: true },
  // Malachia: ruota dentata rovente
  ingranaggio: { fx: 'projectiles/energy-disc', tinta: 'brace', gira: true, scala: 0.75 },
  // Hrimgar: lancia di ghiaccio
  scheggia: { fx: 'ice/ice-lance', gira: true, scala: 0.6, dietro: true },
  // Re Morvane: le anime della sua corte
  anima: { fx: 'critters/ghost', scala: 0.6, cuore: 30 },
  // Nyxara: cometa
  raggio: { fx: 'projectiles/plasma-shot', tinta: 'arcano', gira: true },
  // Nerea: globo d'acqua vera
  goccia: { fx: 'water/water-orb', scala: 0.6, cuore: 52 },
  // Sirio: la stella
  astro: { fx: 'pickups/power-star', scala: 0.85, cuore: 28 },
  globo: { fx: 'projectiles/plasma-shot', gira: true },
};
/** il colpo grosso di Nyxara: un piccolo sole viola invece della stella di Sirio */
const SFERA: Volo = { fx: 'arcane/arcane-orb', scala: 1, cuore: 60 };

export function vesti(px: PixFx, p: Projectile, g: THREE.Object3D, ritardo: number): { voce: Voce | null; modello: boolean } | null {
  // Zaira: la sabbia corre a terra davanti al ventaglio, uno spicchio di fronte a pixel lungo quanto l'onda
  if (p.look === 'sabbia') {
    px.fronte(p.x, p.z, 0.4, 3 + p.r, { tinta: 'sabbia', corsa: 0.4, spesso: 16, ritardo: 0.06, dir: Math.atan2(p.vx, p.vz), arco: 0.9 });
    return { voce: null, modello: false };
  }
  const v = p.look === 'astro' && p.pierce ? SFERA : p.look ? VOLI[p.look] : undefined;
  if (!v) return null;
  const grande = p.r > 0.3 ? 1.35 : 1;
  const voce = px.suona(v.fx, {
    x: p.x, z: p.z, segue: g.position, tinta: v.tinta ?? (p.look === 'globo' ? p.color : undefined),
    scala: (v.scala ?? 1) * (v === SFERA ? 1 : grande), cuore: v.cuore, ritardo, durata: 8,
    dir: v.gira ? Math.atan2(p.vx, p.vz) : undefined, gira: v.gira, strato: v.modello || v.dietro ? 'dietro' : undefined,
  });
  if (!voce) return null;
  g.userData.gira = v.gira;
  return { voce, modello: !!v.modello };
}

interface Urto {
  fx: string;
  tinta?: Tinta;
  scala?: number;
  y?: number;
  cuore?: number;
  /** secondi dell'effetto da mostrare */
  fino?: number;
  /** per i cicli: quanti secondi restano */
  durata?: number;
  velocita?: number;
  /** negativo = salta l'inizio dell'effetto */
  contatto?: number;
  /** segue il verso del colpo */
  verso?: boolean;
  /** comincia questi metri prima del bersaglio, lungo il colpo */
  prima?: number;
  /** quanto cresce sul colpo finale */
  grande?: number;
  /** tiene anche l'impatto della sua scuola */
  anche?: boolean;
}
const URTI: Record<string, Urto> = {
  // chi tira (per aspetto del proiettile)
  spettrale: { fx: 'impacts/hit-spark', tinta: 'cura', verso: true, y: 0.8 },
  giavellotto: { fx: 'impacts/hit-spark', tinta: 'ghiaccio', verso: true, y: 0.8, grande: 1.25 },
  quadrello: { fx: 'impacts/blunt-hit', tinta: 'brace', y: 0.7, cuore: 28, scala: 0.7, fino: 0.4 },
  // il lampo tondo dell'inizio non serve: subito le piume
  alba: { fx: 'holy/feather-burst', scala: 0.6, y: 0.8, tinta: 'oro', fino: 1.1, velocita: 1.5, contatto: -0.26 },
  // i rovi spuntano sotto al bersaglio e non oltre: più lunghi sembrerebbero una portata che non c'è
  seme: { fx: 'nature/thorns', scala: 0.42, velocita: 1.6, grande: 1, verso: true, prima: 0.9 },
  'lama-vento': { fx: 'spawn/poof', scala: 0.45, velocita: 2, contatto: -0.1, grande: 1.5 },
  ingranaggio: { fx: 'impacts/hit-spark', tinta: 'oro', verso: true, y: 0.8 },
  // il blocco intero non si vede: si parte quando è già in frantumi
  scheggia: { fx: 'ice/ice-shatter', scala: 0.45, velocita: 1.5, contatto: -0.2 },
  anima: { fx: 'spawn/soul-rise', scala: 0.42, velocita: 2, fino: 1.3 },
  raggio: { fx: 'arcane/mana-burst', scala: 0.5, cuore: 40, y: 0.8, velocita: 1.6, contatto: -0.03 },
  goccia: { fx: 'water/splash', scala: 0.6, velocita: 1.4 },
  astro: { fx: 'explosions/firework-burst', scala: 0.5, y: 0.8, velocita: 1.4 },
  // chi mena (per eroe; col 2 in fondo = solo il secondo colpo)
  bruno: { fx: 'impacts/blunt-hit', tinta: 'brace', y: 0.7, cuore: 28, scala: 0.7, fino: 0.4 },
  ferro: { fx: 'impacts/blunt-hit', y: 0.7, cuore: 28, scala: 0.85, anche: true },
  kaito: { fx: 'lightning/zap-hit', scala: 0.7, y: 0.8, verso: true, grande: 1.15 },
  ada: { fx: 'impacts/blunt-hit', tinta: 'sacro', y: 0.7, cuore: 28, scala: 0.7, fino: 0.4 },
  thalassa: { fx: 'water/splash', scala: 0.6, velocita: 1.4 },
  // i secondi colpi che stordiscono: la botta di scudo e la padellata
  tobia2: { fx: 'impacts/blunt-hit', tinta: 'metallo', y: 0.7, cuore: 28, scala: 0.85, fino: 0.5 },
  fiamma2: { fx: 'impacts/blunt-hit', tinta: 'brace', y: 0.7, cuore: 28, scala: 0.7, fino: 0.4 },
};
const CRITICO: Urto = { fx: 'impacts/crit-hit', y: 0.75, cuore: 44, scala: 0.7, verso: true };

type Tocco = Extract<GameEvent, { k: 'tocco' }>;
export function urta(px: PixFx, e: Tocco, critico: boolean): boolean {
  const u = e.da ? (e.n === 2 && URTI[e.da + '2']) || URTI[e.da] : undefined;
  if (critico && !px.leggero) suona(px, CRITICO, e);
  return !!u && suona(px, u, e) && !u.anche;
}
const suona = (px: PixFx, u: Urto, e: Tocco) =>
  !!px.suona(u.fx, {
    x: e.x - e.fx * (u.prima ?? 0), z: e.z - e.fz * (u.prima ?? 0), y: u.y, cuore: u.cuore, tinta: u.tinta, contatto: u.contatto ?? 0, velocita: u.velocita, fino: u.fino, durata: u.durata, strato: 'davanti',
    scala: (u.scala ?? 1) * (e.big ? (u.grande ?? 1.35) : 1), dir: u.verso ? Math.atan2(e.fx, e.fz) : undefined,
  });
