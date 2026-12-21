// Trova le differenze: scene disegnate con forme ed emoji (viewBox 300×220).

export interface SceneEl {
  id: string;
  /** Emoji disegnata come testo. */
  e?: string;
  /** Forma: rettangolo arrotondato o cerchio. */
  shape?: 'rect' | 'circle';
  x: number;
  y: number;
  w?: number;
  h?: number;
  r?: number;
  size?: number;
  fill?: string;
}

export interface Change {
  el: string;
  /** Emoji diversa, colore diverso, elemento sparito o capovolto. */
  e?: string;
  fill?: string;
  hide?: true;
  flip?: true;
}

export interface Scene {
  id: string;
  name: string;
  emoji: string;
  els: SceneEl[];
  changes: Change[];
}

export const SCENES: Scene[] = [
  {
    id: 'garden',
    name: 'Giardino',
    emoji: '🌷',
    els: [
      { id: 'sky', shape: 'rect', x: 0, y: 0, w: 300, h: 220, fill: '#cfe9ff' },
      { id: 'hill', shape: 'circle', x: 80, y: 260, r: 150, fill: '#a8dba8' },
      { id: 'hill2', shape: 'circle', x: 250, y: 270, r: 140, fill: '#8fcf95' },
      { id: 'sun', e: '☀️', x: 255, y: 40, size: 36 },
      { id: 'cloud', e: '☁️', x: 70, y: 38, size: 34 },
      { id: 'cloud2', e: '☁️', x: 165, y: 28, size: 24 },
      { id: 'tree', e: '🌳', x: 240, y: 135, size: 62 },
      { id: 'house', e: '🏡', x: 60, y: 140, size: 52 },
      { id: 'tulip', e: '🌷', x: 30, y: 200, size: 26 },
      { id: 'sunflower', e: '🌻', x: 120, y: 195, size: 30 },
      { id: 'rose', e: '🌹', x: 160, y: 205, size: 22 },
      { id: 'butterfly', e: '🦋', x: 160, y: 100, size: 24 },
      { id: 'bee', e: '🐝', x: 200, y: 70, size: 20 },
      { id: 'snail', e: '🐌', x: 210, y: 205, size: 20 },
      { id: 'bird', e: '🐦', x: 120, y: 60, size: 20 },
      { id: 'mushroom', e: '🍄', x: 275, y: 200, size: 22 },
    ],
    changes: [
      { el: 'sun', e: '🌤️' },
      { el: 'cloud2', hide: true },
      { el: 'tulip', e: '🌼' },
      { el: 'butterfly', flip: true },
      { el: 'bee', hide: true },
      { el: 'snail', e: '🐞' },
      { el: 'bird', flip: true },
      { el: 'mushroom', hide: true },
      { el: 'rose', e: '🌸' },
      { el: 'cloud', e: '🌈' },
      { el: 'house', e: '🏠' },
      { el: 'hill2', fill: '#c6e7a0' },
    ],
  },
  {
    id: 'night',
    name: 'Cielo notturno',
    emoji: '🌙',
    els: [
      { id: 'sky', shape: 'rect', x: 0, y: 0, w: 300, h: 220, fill: '#2b2f5a' },
      { id: 'ground', shape: 'rect', x: 0, y: 175, w: 300, h: 45, fill: '#3f4a7a' },
      { id: 'moon', e: '🌙', x: 240, y: 45, size: 40 },
      { id: 's1', e: '⭐', x: 40, y: 30, size: 16 },
      { id: 's2', e: '⭐', x: 110, y: 55, size: 12 },
      { id: 's3', e: '✨', x: 170, y: 25, size: 18 },
      { id: 's4', e: '⭐', x: 70, y: 95, size: 12 },
      { id: 's5', e: '🌟', x: 195, y: 85, size: 16 },
      { id: 'comet', e: '☄️', x: 135, y: 30, size: 20 },
      { id: 'house', e: '🏠', x: 70, y: 160, size: 48 },
      { id: 'tree', e: '🌲', x: 150, y: 155, size: 50 },
      { id: 'tree2', e: '🌲', x: 185, y: 165, size: 34 },
      { id: 'owl', e: '🦉', x: 250, y: 150, size: 34 },
      { id: 'cat', e: '🐈‍⬛', x: 25, y: 200, size: 24 },
      { id: 'cloud', e: '☁️', x: 260, y: 100, size: 26 },
      { id: 'tent', e: '⛺', x: 225, y: 205, size: 26 },
    ],
    changes: [
      { el: 'moon', e: '🌕' },
      { el: 's2', hide: true },
      { el: 's3', e: '⭐' },
      { el: 's5', hide: true },
      { el: 'comet', flip: true },
      { el: 'tree2', hide: true },
      { el: 'owl', e: '🦇' },
      { el: 'cat', flip: true },
      { el: 'cloud', hide: true },
      { el: 'tent', e: '🔥' },
      { el: 'ground', fill: '#5a4a7a' },
      { el: 's4', e: '🪐' },
    ],
  },
  {
    id: 'room',
    name: 'Cameretta',
    emoji: '🛏️',
    els: [
      { id: 'wall', shape: 'rect', x: 0, y: 0, w: 300, h: 220, fill: '#fde7e0' },
      { id: 'floor', shape: 'rect', x: 0, y: 165, w: 300, h: 55, fill: '#e8c9b0' },
      { id: 'window', shape: 'rect', x: 30, y: 25, w: 70, h: 60, r: 8, fill: '#bfe3ff' },
      { id: 'rug', shape: 'rect', x: 110, y: 185, w: 110, h: 22, r: 11, fill: '#d9b6ea' },
      { id: 'moonw', e: '🌙', x: 65, y: 60, size: 22 },
      { id: 'clock', e: '🕰️', x: 160, y: 45, size: 28 },
      { id: 'frame', e: '🖼️', x: 235, y: 50, size: 34 },
      { id: 'bed', e: '🛏️', x: 210, y: 150, size: 70 },
      { id: 'teddy', e: '🧸', x: 190, y: 120, size: 24 },
      { id: 'plant', e: '🪴', x: 35, y: 155, size: 40 },
      { id: 'lamp', e: '🪔', x: 105, y: 150, size: 24 },
      { id: 'books', e: '📚', x: 140, y: 150, size: 26 },
      { id: 'cat', e: '🐈', x: 160, y: 200, size: 24 },
      { id: 'slippers', e: '🩴', x: 265, y: 205, size: 20 },
      { id: 'balloon', e: '🎈', x: 120, y: 85, size: 26 },
      { id: 'cup', e: '☕', x: 75, y: 200, size: 20 },
    ],
    changes: [
      { el: 'moonw', e: '☀️' },
      { el: 'clock', hide: true },
      { el: 'frame', e: '🪞' },
      { el: 'teddy', e: '🐰' },
      { el: 'plant', e: '🌵' },
      { el: 'books', hide: true },
      { el: 'cat', flip: true },
      { el: 'slippers', hide: true },
      { el: 'balloon', e: '🎀' },
      { el: 'cup', e: '🧃' },
      { el: 'rug', fill: '#a9d8c0' },
      { el: 'window', fill: '#ffd9a8' },
    ],
  },
];

/** Posizione e raggio "toccabile" di un elemento cambiato. */
export function hitArea(el: SceneEl): { x: number; y: number; r: number } {
  if (el.e) return { x: el.x, y: el.y - (el.size ?? 20) * 0.35, r: Math.max(18, (el.size ?? 20) * 0.6) };
  // Per le colline, il segno va sulla parte visibile.
  if (el.shape === 'circle') return { x: el.x, y: Math.min(el.y - (el.r ?? 0) * 0.75, 200), r: 30 };
  return { x: el.x + (el.w ?? 0) / 2, y: el.y + (el.h ?? 0) / 2, r: Math.min(40, Math.max(14, Math.min(el.w ?? 0, el.h ?? 0) / 2 + 6)) };
}

/** Il tocco (x, y) in coordinate della scena centra la differenza? Le forme colorate si toccano in qualsiasi punto. */
export function hits(el: SceneEl, x: number, y: number): boolean {
  if (el.shape === 'rect') return x >= el.x - 6 && x <= el.x + (el.w ?? 0) + 6 && y >= el.y - 6 && y <= el.y + (el.h ?? 0) + 6;
  if (el.shape === 'circle') return (x - el.x) ** 2 + (y - el.y) ** 2 <= ((el.r ?? 0) + 6) ** 2;
  const a = hitArea(el);
  return (x - a.x) ** 2 + (y - a.y) ** 2 <= a.r ** 2;
}
