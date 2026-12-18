// Temi: ogni tema è una coppia di colori; da lì si ricava tutta la palette, chiara o scura.
import type { Settings } from './types';

export interface ThemeDef {
  id: string;
  name: string;
  colors: [string, string];
  /** Sempre scuro (es. Galassia). */
  dark?: boolean;
  /** Serie da completare per sbloccarlo. */
  lockedBy?: string;
}

export const THEMES: ThemeDef[] = [
  { id: 'aurora', name: 'Aurora', colors: ['#7c5cff', '#ff6fb1'] },
  { id: 'menta', name: 'Menta', colors: ['#12b886', '#4dabf7'] },
  { id: 'oceano', name: 'Oceano', colors: ['#2f6bff', '#22d3ee'] },
  { id: 'pesca', name: 'Pesca', colors: ['#ff7a59', '#ffb84d'] },
  { id: 'ciliegia', name: 'Ciliegia', colors: ['#e5383b', '#ff8fab'] },
  { id: 'limone', name: 'Limone', colors: ['#5c940d', '#fab005'] },
  { id: 'notte', name: 'Mezzanotte', colors: ['#5c7cfa', '#cc5de8'], dark: true },
  { id: 'mono', name: 'Grafite', colors: ['#343a40', '#868e96'] },
  { id: 'foresta', name: 'Foresta', colors: ['#2b9348', '#a7c957'], lockedBy: 'bosco' },
  { id: 'abisso', name: 'Abisso', colors: ['#00b4d8', '#3a0ca3'], dark: true, lockedBy: 'mare' },
  { id: 'galassia', name: 'Galassia', colors: ['#9d4edd', '#4cc9f0'], dark: true, lockedBy: 'spazio' },
  { id: 'zucchero', name: 'Zucchero filato', colors: ['#ff8fc7', '#a78bfa'], lockedBy: 'dolci' },
  { id: 'pastello', name: 'Pastello', colors: ['#74c0fc', '#f783ac'], lockedBy: 'meteo' },
  { id: 'neon', name: 'Neon', colors: ['#f72585', '#4cc9f0'], dark: true, lockedBy: 'musica' },
  { id: 'incanto', name: 'Incanto', colors: ['#b5179e', '#7209b7'], lockedBy: 'fantasy' },
  { id: 'tramonto', name: 'Tramonto', colors: ['#f3722c', '#c9184a'], lockedBy: 'viaggi' },
  { id: 'savana', name: 'Savana', colors: ['#e09f3e', '#9e2a2b'], lockedBy: 'safari' },
  { id: 'prato', name: 'Prato', colors: ['#6a994e', '#f2b5d4'], lockedBy: 'fattoria' },
  { id: 'oro', name: 'Oro', colors: ['#d4a017', '#b5651d'], lockedBy: 'tesori' },
];

export function hexToHsl(hex: string): [number, number, number] {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex);
  const n = m ? parseInt(m[1], 16) : 0x7c5cff;
  const r = ((n >> 16) & 255) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  const l = (max + min) / 2;
  let h = 0, s = 0;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
    h *= 60;
  }
  return [Math.round(h), Math.round(s * 100), Math.round(l * 100)];
}

const hsl = (h: number, s: number, l: number, a = 1) => `hsl(${Math.round(((h % 360) + 360) % 360)} ${s}% ${l}%${a < 1 ? ` / ${a}` : ''})`;

export function palette(colors: [string, string], dark: boolean): Record<string, string> {
  const [h1, s1raw, l1] = hexToHsl(colors[0]);
  const [h2, s2raw, l2] = hexToHsl(colors[1]);
  const s1 = Math.max(s1raw < 12 ? s1raw : 40, Math.min(90, s1raw));
  const s2 = Math.max(s2raw < 12 ? s2raw : 40, Math.min(92, s2raw));
  const grey = s1raw < 12;
  const a1 = dark ? hsl(h1, s1, Math.max(60, Math.min(70, l1 + 12))) : hsl(h1, s1, Math.min(52, Math.max(grey ? 20 : 42, l1)));
  const a2 = dark ? hsl(h2, s2, Math.max(62, Math.min(72, l2 + 10))) : hsl(h2, s2, Math.min(60, Math.max(grey ? 45 : 48, l2)));
  const ts = grey ? 6 : 30;
  if (dark) {
    return {
      '--accent': a1,
      '--accent-2': a2,
      '--on-accent': hsl(h1, 30, 8),
      '--accent-soft': hsl(h1, s1 * 0.6, 22),
      '--bg': hsl(h1, grey ? 4 : 32, 7),
      '--bg-2': hsl(h2, grey ? 4 : 30, 10),
      '--surface': hsl(h1, grey ? 4 : 22, 13, 0.78),
      '--surface-solid': hsl(h1, grey ? 4 : 22, 13),
      '--surface-2': hsl(h1, grey ? 4 : 20, 18),
      '--text': hsl(h1, 20, 95),
      '--muted': hsl(h1, 12, 68),
      '--line': hsl(h1, 18, 22),
      '--blob-1': hsl(h1, s1, 40, 0.45),
      '--blob-2': hsl(h2, s2, 42, 0.38),
      '--blob-3': hsl((h1 + h2) / 2 + 40, 60, 40, 0.28),
      '--shadow': `0 1px 2px rgba(0,0,0,.4), 0 14px 34px -14px ${hsl(h1, s1, 40, 0.55)}`,
      '--glow': hsl(h1, s1, 60, 0.45),
    };
  }
  return {
    '--accent': a1,
    '--accent-2': a2,
    '--on-accent': '#fff',
    '--accent-soft': hsl(h1, s1, 94),
    '--bg': hsl(h1, ts + 30, 97),
    '--bg-2': hsl(h2, ts + 35, 95),
    '--surface': 'rgba(255,255,255,.72)',
    '--surface-solid': '#fff',
    '--surface-2': hsl(h1, ts + 10, 95),
    '--text': hsl(h1, ts, 13),
    '--muted': hsl(h1, 10, 44),
    '--line': hsl(h1, ts, 90),
    '--blob-1': hsl(h1, s1, 82, 0.7),
    '--blob-2': hsl(h2, s2, 82, 0.6),
    '--blob-3': hsl((h1 + h2) / 2 + 40, 70, 86, 0.6),
    '--shadow': `0 1px 2px rgba(30,20,60,.05), 0 14px 34px -16px ${hsl(h1, s1, 45, 0.35)}`,
    '--glow': hsl(h1, s1, 60, 0.35),
  };
}

export function themeColors(s: Settings): { colors: [string, string]; forceDark: boolean } {
  if (s.theme === 'custom') return { colors: s.custom, forceDark: false };
  const t = THEMES.find((x) => x.id === s.theme) ?? THEMES[0];
  return { colors: t.colors, forceDark: !!t.dark };
}

export function applyTheme(s: Settings, systemDark: boolean) {
  const { colors, forceDark } = themeColors(s);
  const dark = forceDark || s.dark === 'on' || (s.dark === 'auto' && systemDark);
  const root = document.documentElement;
  const pal = palette(colors, dark);
  for (const [k, v] of Object.entries(pal)) root.style.setProperty(k, v);
  root.dataset.dark = dark ? 'on' : 'off';
  root.dataset.anim = s.anim ? 'on' : 'off';
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', pal['--bg']);
}
