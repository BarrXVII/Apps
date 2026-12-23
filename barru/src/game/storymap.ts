// Dove stanno, sulla mappa vera, i luoghi della storia e la Cripta: si agganciano a luoghi,
// abitanti, oggetti e tane che esistono già (mai coordinate fisse), così la mappa può cambiare.
import { walkable } from './dungeon';
import { LAIRS, type Building, type OverworldData } from './overworld';
import { sottoBuilding } from './sotterranei';
import { CRYPT_ID, FINAL_BOSS, SPOTS, type StorySpot } from './story';

const cache = new WeakMap<OverworldData, Map<string, { x: number; z: number } | null>>();

/** Punto d'aggancio di un luogo della storia (centro della casella), o null se non esiste. */
export function anchorPos(d: OverworldData, s: StorySpot): { x: number; y: number } | null {
  const a = s.anchor;
  if (a.kind === 'landmark') {
    const l = d.landmarks.find((m) => m.id === a.id);
    return l ? { x: l.x, y: l.y } : null;
  }
  if (a.kind === 'npc') {
    const n = d.npcs.find((m) => m.id === a.id);
    return n ? { x: n.x, y: n.y } : null;
  }
  if (a.kind === 'prop') {
    const p = d.props.find((m) => m.kind === a.id);
    return p ? { x: p.x, y: p.y } : null;
  }
  const l = LAIRS[a.id];
  return l ? { x: l.x, y: l.y } : null;
}

/** Posizione nel mondo di un luogo della storia: la casella libera più vicina al punto voluto. */
export function spotPos(d: OverworldData, id: string): { x: number; z: number } | null {
  let m = cache.get(d);
  if (!m) cache.set(d, (m = new Map()));
  if (m.has(id)) return m.get(id)!;
  const s = SPOTS.find((x) => x.id === id);
  const a = s ? anchorPos(d, s) : null;
  let out: { x: number; z: number } | null = null;
  if (s && a) {
    const tx = Math.round(a.x + s.dx);
    const ty = Math.round(a.y + s.dz);
    // a spirale: la prima casella calpestabile (con un po' di spazio attorno) vicina al punto voluto
    for (let r = 0; r <= 6 && !out; r++)
      for (let oy = -r; oy <= r && !out; oy++)
        for (let ox = -r; ox <= r && !out; ox++) {
          if (Math.max(Math.abs(ox), Math.abs(oy)) !== r) continue;
          const x = tx + ox;
          const y = ty + oy;
          if (walkable(d, x, y) && walkable(d, x + 1, y) && walkable(d, x - 1, y) && walkable(d, x, y + 1)) out = { x: x + 0.5, z: y + 0.5 };
        }
    if (!out) out = { x: tx + 0.5, z: ty + 0.5 };
  }
  m.set(id, out);
  return out;
}

/** La Cripta sotto la fontana: un edificio "finto" (non sta nella mappa) con il Re in fondo. */
export function cryptBuilding(d: OverworldData): Building {
  const f = spotPos(d, 'fontana') ?? { x: d.start.x + 0.5, z: d.start.y + 0.5 };
  const x = Math.floor(f.x);
  const y = Math.floor(f.z);
  return { id: CRYPT_ID, kind: 'grotta', name: 'Cripta di Pietranera', x: x - 1, y: y - 1, w: 3, h: 2, door: { x, y: y - 1 }, region: 'cimitero', tier: 13, boss: FINAL_BOSS };
}

/** L'edificio con questo id: quelli della mappa, più la Cripta e i piani dei sotterranei. */
export function storyBuilding(d: OverworldData, id: number): Building | undefined {
  return id === CRYPT_ID ? cryptBuilding(d) : sottoBuilding(d, id);
}
