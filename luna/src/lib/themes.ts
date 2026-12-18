// Temi di colore. I temi fissi sono nel CSS ([data-theme]); quello "a scelta"
// ricava la palette dal colore scelto e la applica come variabili.
import { appearanceOf, type Appearance, type Settings, type ThemeId } from './types';

export const THEMES: { id: ThemeId; name: string; swatch: [string, string, string] }[] = [
  { id: 'rose', name: 'Rosa cipria', swatch: ['#fff6f2', '#ef6f82', '#f59a7c'] },
  { id: 'peach', name: 'Albicocca', swatch: ['#fff7ef', '#f0845a', '#f6b25e'] },
  { id: 'mint', name: 'Menta e salvia', swatch: ['#f3faf6', '#3fa98a', '#8cc49a'] },
  { id: 'lavender', name: 'Lavanda', swatch: ['#f7f4ff', '#9577e6', '#d18be0'] },
  { id: 'sky', name: 'Cielo', swatch: ['#f2f8ff', '#4a90e2', '#5cc6d6'] },
  { id: 'neutral', name: 'Minimal', swatch: ['#faf8f5', '#8c2f45', '#b9876a'] },
];

function hexToHsl(hex: string): [number, number, number] {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex);
  const n = m ? parseInt(m[1], 16) : 0xe86a8a;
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

const hsl = (h: number, s: number, l: number, a = 1) => `hsl(${((h % 360) + 360) % 360} ${s}% ${l}%${a < 1 ? ` / ${a}` : ''})`;

/** Palette completa dal colore scelto. */
export function customPalette(hex: string): Record<string, string> {
  const [h, s0] = hexToHsl(hex);
  const s = Math.max(35, Math.min(85, s0));
  return {
    '--accent': hsl(h, s, 58),
    '--accent-2': hsl(h + 28, s, 64),
    '--accent-soft': hsl(h, s, 93),
    '--chip-on': hsl(h, s, 34),
    '--bg': hsl(h, 60, 97.5),
    '--line': hsl(h, 35, 91),
    '--card-border': hsl(h, 35, 92, 0.7),
    '--t-coral': hsl(h, 70, 92),
    '--t-peach': hsl(h + 35, 75, 92),
    '--t-lilac': hsl(h - 45, 70, 93),
    '--t-mint': hsl(h + 150, 45, 91),
    '--blob-1': hsl(h, 75, 90),
    '--blob-2': hsl(h - 45, 70, 92),
    '--blob-3': hsl(h + 35, 80, 90),
    '--ring-b': hsl(h, 60, 95),
    '--shadow': `0 1px 2px rgba(46, 31, 42, .04), 0 10px 30px -12px ${hsl(h, s, 58, 0.28)}`,
  };
}

const CUSTOM_KEYS = Object.keys(customPalette('#e86a8a'));

/** Applica aspetto e modalità alla pagina intera (anche finestre e fogli fuori dall'app). */
export function applyAppearance(settings: Settings | null, systemDark: boolean) {
  const a: Appearance = appearanceOf(settings);
  const root = document.documentElement;
  const pregnant = !!settings?.pregnancy;
  const dark = a.dark === 'on' || (a.dark === 'auto' && systemDark);
  root.dataset.mode = pregnant ? 'pregnancy' : 'cycle';
  root.dataset.theme = a.theme;
  root.dataset.dark = dark ? 'on' : 'off';
  root.dataset.text = a.textSize;
  root.dataset.corners = a.corners;
  root.dataset.deco = a.decorations ? 'on' : 'off';
  root.dataset.anim = a.animations ? 'on' : 'off';
  root.dataset.fertile = a.showFertile ? 'on' : 'off';
  // Il tema "a scelta" non tocca la gravidanza, che resta lavanda e azzurro.
  const pal = a.theme === 'custom' && !pregnant ? customPalette(a.customColor) : null;
  for (const k of CUSTOM_KEYS) {
    if (pal && !(dark && /^--(bg|line|card-border|t-|blob-|ring-b|accent-soft|chip-on)/.test(k))) root.style.setProperty(k, pal[k]);
    else root.style.removeProperty(k);
  }
  requestAnimationFrame(() => {
    const bg = getComputedStyle(root).getPropertyValue('--bg').trim();
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', bg || '#fff6f2');
  });
}
