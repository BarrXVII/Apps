// Icone in pixel art per l'interfaccia, disegnate via codice e convertite in immagini.

import { Painter } from '../art/pix';
import { weaponSprite } from '../art/characters';

const cache = new Map<string, string>();

export function icon(name: string): string {
  const hit = cache.get(name);
  if (hit) return hit;
  const p = new Painter(16, 16);
  draw(p, name);
  p.outline('#14101a');
  const url = p.c.toDataURL();
  cache.set(name, url);
  return url;
}

export function weaponIcon(art: Parameters<typeof weaponSprite>[0]): string {
  const key = 'w_' + art;
  const hit = cache.get(key);
  if (hit) return hit;
  const p = new Painter(22, 10);
  if (art === 'fists') {
    p.blob(10, 5, 4, 3, '#e0b088'); p.fill(7, 3, 7, 1, '#c8946a'); p.outline('#14101a');
  } else p.x.drawImage(weaponSprite(art), 1, 1);
  const url = p.c.toDataURL();
  cache.set(key, url);
  return url;
}

export function img(name: string, cls = 'ico') { return `<img class="${cls}" src="${icon(name)}" alt="">`; }

function draw(p: Painter, n: string) {
  switch (n) {
    case 'legno': p.fill(2, 6, 12, 5, '#9b6a3b'); p.fill(2, 6, 12, 1, '#c08c55'); p.blob(13, 8, 2, 2, '#d8b080'); p.px(13, 8, '#8a5a32'); p.fill(4, 9, 6, 1, '#7a4f2a'); break;
    case 'rottami': p.blob(8, 8, 5, 5, '#8a8478'); p.blob(8, 8, 2, 2, '#4a4640'); for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; p.px(8 + Math.cos(a) * 6, 8 + Math.sin(a) * 6, '#a8a090'); } break;
    case 'metallo': p.fill(2, 7, 12, 5, '#9aa2aa'); p.fill(4, 5, 8, 2, '#c8d0d8'); p.fill(2, 11, 12, 1, '#6a7078'); break;
    case 'stoffa': p.fill(3, 4, 10, 8, '#b890c0'); p.fill(3, 4, 10, 2, '#d8b8e0'); p.fill(5, 7, 6, 1, '#8a6a90'); p.fill(4, 11, 3, 2, '#b890c0'); break;
    case 'componenti': p.fill(3, 4, 10, 8, '#2a6a4a'); p.fill(5, 6, 6, 4, '#1e2a24'); for (let i = 4; i < 13; i += 2) { p.px(i, 3, '#d8c070'); p.px(i, 12, '#d8c070'); } p.px(7, 7, '#5ad0a0'); break;
    case 'cibo': p.fill(4, 4, 8, 9, '#b8bec6'); p.fill(4, 6, 8, 5, '#d84a3a'); p.fill(4, 4, 8, 1, '#e8eef4'); p.fill(6, 8, 4, 1, '#f0e0a0'); break;
    case 'acqua': p.blob(8, 10, 4, 4, '#4a98e0'); p.fill(7, 3, 2, 4, '#4a98e0'); p.fill(6, 6, 4, 2, '#4a98e0'); p.px(6, 9, '#c8e8ff'); p.px(6, 10, '#c8e8ff'); break;
    case 'medicine': p.fill(3, 3, 10, 10, '#f0ece4'); p.fill(7, 5, 2, 6, '#d83a3a'); p.fill(5, 7, 6, 2, '#d83a3a'); break;
    case 'carburante': p.fill(4, 4, 8, 10, '#c83a2a'); p.fill(4, 4, 8, 1, '#e86a5a'); p.fill(10, 2, 2, 3, '#3a3a3e'); p.fill(6, 7, 4, 4, '#a82a1a'); break;
    case 'bossoli': for (let i = 0; i < 3; i++) { p.fill(3 + i * 4, 5 - (i % 2), 3, 8, '#e8c060'); p.fill(3 + i * 4, 5 - (i % 2), 3, 2, '#a88030'); } break;
    case 'ammo': for (let i = 0; i < 3; i++) { p.fill(3 + i * 4, 6, 3, 7, '#e8c060'); p.fill(3 + i * 4, 3, 3, 3, '#b08040'); } break;
    case 'ammo_leggere': for (let i = 0; i < 4; i++) { p.fill(2 + i * 3, 6, 2, 7, '#e8c060'); p.fill(2 + i * 3, 4, 2, 2, '#b08040'); p.px(2 + i * 3, 6, '#fff0b0'); } break;
    case 'ammo_cartucce': for (let i = 0; i < 3; i++) { p.fill(2 + i * 4, 4, 3, 7, '#c83a2a'); p.fill(2 + i * 4, 11, 3, 3, '#d8b040'); p.px(2 + i * 4, 5, '#e86a5a'); } break;
    case 'ammo_fucile': for (let i = 0; i < 3; i++) { p.fill(3 + i * 4, 5, 2, 9, '#d8a840'); p.fill(3 + i * 4, 2, 2, 3, '#a87038'); p.px(3 + i * 4, 6, '#fff0b0'); } break;
    case 'attack': p.fill(3, 11, 3, 3, '#7a4f2a'); p.fill(5, 9, 2, 2, '#d8c070'); for (let i = 0; i < 7; i++) p.fill(6 + i, 8 - i, 2, 2, i < 1 ? '#d8c070' : '#e8eef4'); break;
    case 'use': p.fill(5, 6, 7, 7, '#f0c8a0'); for (let i = 0; i < 4; i++) p.fill(5 + i * 2, 2 + (i === 0 ? 2 : 0), 2, 5, '#f0c8a0'); p.fill(3, 8, 3, 3, '#f0c8a0'); p.fill(6, 12, 5, 1, '#c8946a'); break;
    case 'reload': for (let i = 0; i < 3; i++) { p.fill(3 + i * 4, 6, 3, 7, '#e8c060'); p.fill(3 + i * 4, 3, 3, 3, '#b08040'); } p.fill(2, 13, 12, 1, '#d8c070'); break;
    case 'build': p.fill(3, 9, 9, 2, '#9b6a3b'); p.fill(2, 3, 6, 5, '#8d939b'); p.fill(2, 3, 6, 1, '#c8d0d8'); p.fill(7, 8, 2, 6, '#9b6a3b'); break;
    case 'bag': p.blob(8, 10, 5, 4, '#8a6440'); p.fill(4, 5, 8, 6, '#8a6440'); p.fill(5, 3, 6, 3, '#6a4a2a'); p.fill(5, 8, 6, 2, '#6a4a2a'); p.px(8, 9, '#d8c070'); break;
    case 'map': p.fill(2, 3, 12, 10, '#d8c8a0'); p.fill(6, 3, 1, 10, '#a89870'); p.fill(10, 3, 1, 10, '#a89870'); p.fill(3, 7, 3, 2, '#6a9a4a'); p.px(12, 6, '#d83a3a'); p.px(11, 7, '#d83a3a'); p.px(12, 8, '#d83a3a'); break;
    case 'pause': p.fill(4, 3, 3, 10, '#e8e0d0'); p.fill(9, 3, 3, 10, '#e8e0d0'); break;
    case 'molotov': p.fill(6, 6, 5, 8, '#7ab05a'); p.fill(7, 3, 3, 3, '#5a8a3a'); p.fill(7, 1, 3, 2, '#e8e0d0'); p.px(8, 0, '#ff9a2a'); p.px(9, 0, '#ffd24a'); p.px(7, 8, '#bfe0a0'); break;
    case 'granata': p.blob(8, 9, 4, 4, '#4a5a3a'); p.fill(7, 3, 3, 3, '#8d939b'); p.fill(10, 4, 3, 1, '#8d939b'); p.px(6, 8, '#6a7a5a'); break;
    case 'bende': p.fill(3, 5, 10, 7, '#f0ece4'); p.fill(3, 7, 10, 1, '#c8c0b0'); p.fill(3, 10, 10, 1, '#c8c0b0'); p.fill(11, 5, 2, 7, '#e8e0d0'); break;
    case 'medikit': p.fill(2, 4, 12, 9, '#d83a3a'); p.fill(7, 6, 2, 5, '#f0ece4'); p.fill(5, 8, 6, 1, '#f0ece4'); p.fill(6, 2, 4, 2, '#8a2a2a'); break;
    case 'scatoletta': draw(p, 'cibo'); break;
    case 'borraccia': p.fill(5, 4, 6, 10, '#5a6340'); p.fill(6, 2, 4, 2, '#3a3a3e'); p.fill(5, 7, 6, 1, '#7a8a5a'); break;
    case 'heart': p.blob(5, 6, 3, 3, '#e04a4a'); p.blob(11, 6, 3, 3, '#e04a4a'); for (let i = 0; i < 6; i++) p.fill(2 + i, 7 + i, 12 - i * 2, 1, '#e04a4a'); p.px(4, 5, '#ff9a9a'); break;
    case 'fame': draw(p, 'cibo'); break;
    case 'sete': draw(p, 'acqua'); break;
    case 'sun': p.blob(8, 8, 4, 4, '#ffd24a'); for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; p.px(8 + Math.cos(a) * 7, 8 + Math.sin(a) * 7, '#ffb02a'); } break;
    case 'moon': p.blob(8, 8, 5, 5, '#d8e0f0'); p.blob(10, 6, 4, 4, '#0000'); p.x.clearRect(9, 3, 6, 7); p.px(6, 9, '#a8b0c8'); break;
    case 'skull': p.blob(8, 7, 5, 5, '#e8e0d0'); p.fill(5, 7, 2, 2, '#1b1520'); p.fill(9, 7, 2, 2, '#1b1520'); p.fill(6, 12, 4, 2, '#e8e0d0'); p.px(8, 10, '#1b1520'); break;
    case 'falo': for (let i = 0; i < 4; i++) p.fill(3 + i * 3, 11, 2, 3, '#6a4a2a'); p.blob(8, 8, 3, 4, '#ff8a2a'); p.blob(8, 9, 2, 2, '#ffd24a'); break;
    case 'radio': p.fill(2, 6, 12, 8, '#3a3e36'); p.fill(3, 7, 5, 4, '#2a2e26'); p.fill(9, 8, 4, 1, '#d8c070'); p.px(11, 10, '#7ae03a'); p.fill(12, 1, 1, 6, '#8d939b'); break;
    case 'level': p.fill(7, 3, 2, 10, '#ffd24a'); p.fill(4, 6, 8, 2, '#ffd24a'); p.fill(5, 4, 6, 1, '#ffd24a'); p.fill(6, 3, 4, 1, '#ffd24a'); break;
    case 'warn': p.fill(7, 2, 2, 8, '#ffcf5a'); p.fill(7, 12, 2, 2, '#ffcf5a'); break;
    case 'key': p.blob(5, 8, 3, 3, '#e3c24a'); p.blob(5, 8, 1, 1, '#0000'); p.x.clearRect(5, 8, 1, 1); p.fill(8, 7, 6, 2, '#e3c24a'); p.fill(12, 9, 2, 2, '#e3c24a'); break;
    case 'sleep': p.blob(8, 8, 5, 5, '#d8e0f0'); p.x.clearRect(9, 2, 7, 8); break;
    case 'shop': p.fill(2, 7, 12, 7, '#9b6a3b'); for (let i = 0; i < 4; i++) p.fill(2 + i * 3, 3, 3, 4, i % 2 ? '#e8e0d0' : '#c83a2a'); p.fill(6, 10, 4, 4, '#4a3420'); break;
    case 'stash': p.fill(2, 5, 12, 8, '#7a5432'); p.fill(2, 5, 12, 3, '#9b7244'); p.fill(7, 8, 2, 2, '#d8c070'); break;
    case 'weapon': p.x.drawImage(weaponSprite('rifle'), -2, 4); break;
    case 'people': p.blob(5, 6, 2, 2, '#f0c8a0'); p.fill(3, 9, 5, 5, '#5a6a3a'); p.blob(11, 5, 2, 2, '#c8946a'); p.fill(9, 8, 5, 6, '#7a3a3a'); break;
    case 'quest': p.fill(4, 2, 8, 12, '#d8c8a0'); for (let y = 4; y < 12; y += 2) p.fill(5, y, 6, 1, '#8a7a5a'); p.fill(11, 2, 2, 3, '#c83a2a'); break;
    case 'gear': p.blob(8, 8, 4, 4, '#a8b0b8'); p.blob(8, 8, 1, 1, '#2a2a2e'); for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; p.fill(7 + Math.cos(a) * 5, 7 + Math.sin(a) * 5, 2, 2, '#a8b0b8'); } break;
    case 'demolisci': p.fill(3, 10, 10, 3, '#8c4a36'); p.fill(5, 3, 2, 8, '#9b6a3b'); p.fill(3, 2, 6, 3, '#5d636b'); p.px(11, 7, '#ff9a2a'); p.px(12, 5, '#ffd24a'); break;
    case 'ripara': p.fill(3, 11, 10, 2, '#9b7244'); p.fill(9, 2, 3, 9, '#8d939b'); p.fill(8, 2, 5, 2, '#5d636b'); p.px(5, 8, '#7aff7a'); p.fill(4, 7, 3, 1, '#7aff7a'); p.fill(5, 6, 1, 3, '#7aff7a'); break;
    case 'close': for (let i = 0; i < 9; i++) { p.fill(3 + i, 3 + i, 2, 2, '#e8e0d0'); p.fill(12 - i, 3 + i, 2, 2, '#e8e0d0'); } break;
    default: p.blob(8, 8, 5, 5, '#ff00ff');
  }
}
