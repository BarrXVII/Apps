// Il pozzo dei Fondatori: uno spaccato della città sepolta, un piano accanto all'altro, dal più alto
// al più profondo. Finestra ferma: si vedono sempre tutti e quattro.
import './sotterranei.css';
import type { Profile } from '../game/save';
import { SOTTO, chiuso, type Piano } from '../game/sotterranei';
import { h } from './dom';
import { pxIcon } from './pxicons';
import { play } from '../audio';

const W = 88, H = 56;
const quadri = new Map<string, string>();

/** Il disegno di un piano, a pixel: tinte spente quando è ancora chiuso. */
function quadro(id: Piano['id'], aperto: boolean): string {
  const k = `${id}${aperto}`;
  const pronto = quadri.get(k);
  if (pronto) return pronto;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d')!;
  const r = (x: number, y: number, w: number, hh: number, col: string) => ((g.fillStyle = col), g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(hh)));
  const M = { cisterna: ['#1a2422', '#33473f', '#4d655a', '#6f8a7a'], ossario: ['#1c1712', '#43372a', '#66543e', '#8c7656'], fucine: ['#1c100c', '#472a1e', '#6c4026', '#9a6234'], soglia: ['#10151c', '#27323e', '#405060', '#6c8494'] }[id];
  // conci sfalsati, ognuno col labbro in luce
  r(0, 0, W, H, M[0]);
  for (let y = 0, j = 0; y < H - 12; y += 6, j++)
    for (let x = -(j % 2) * 6, i = 0; x < W; x += 12, i++) {
      r(x, y, 11, 5, (i * 7 + j * 3) % 5 === 0 ? M[2] : M[1]);
      r(x, y, 11, 1, M[2]);
    }
  /** arco: il vano scuro coi conci attorno */
  const arco = (cx: number, base: number, rr: number, alt: number, dentro: string) => {
    for (let y = 0; y < alt; y++) {
      const w = y < rr ? Math.sqrt(rr * rr - (rr - y) * (rr - y)) : rr;
      r(cx - w - 2, base - alt + y, w * 2 + 4, 1, y % 4 === 3 ? M[1] : M[3]);
    }
    for (let y = 2; y < alt; y++) {
      const q = rr - 1, w = y - 2 < q ? Math.sqrt(Math.max(0, q * q - (q - y + 2) ** 2)) : q;
      r(cx - w, base - alt + y, w * 2, 1, dentro);
    }
  };
  if (id === 'cisterna') {
    for (const x of [15, 44, 73]) arco(x, 44, 11, 32, '#0b1213');
    r(0, 42, W, 14, '#12363a');
    for (let y = 43; y < H; y += 3) for (let x = (y * 7) % 11; x < W; x += 13) r(x, y, 6, 1, y < 48 ? '#6adcc8' : '#2c7a78');
    r(42, 20, 4, 24, '#7ae0d0');
    r(43, 20, 1, 24, '#d8fff4');
    r(38, 42, 12, 2, '#d8fff4');
    r(38, 16, 12, 5, '#8a5a2c');
    r(38, 16, 12, 1, '#d09a50');
  } else if (id === 'ossario') {
    for (let j = 0; j < 3; j++)
      for (let i = 0; i < 6; i++) {
        const x = 5 + i * 14, y = 4 + j * 14;
        r(x, y, 10, 10, '#0e0a07');
        r(x, y + 10, 10, 1, M[3]);
        if ((i + j * 2) % 5 === 4) {
          r(x + 4, y + 5, 2, 5, '#f0e4c4');
          r(x + 4, y + 2, 2, 3, '#ffd27a');
          continue;
        }
        r(x + 2, y + 2, 6, 5, '#d8caa4');
        r(x + 3, y + 7, 4, 2, '#b8a880');
        r(x + 3, y + 4, 1, 2, '#1a120c');
        r(x + 6, y + 4, 1, 2, '#1a120c');
      }
    r(0, 46, W, 10, '#33291f');
    for (let x = 2; x < W; x += 9) r(x, 47 + (x % 3), 5, 2, '#b8a880');
  } else if (id === 'fucine') {
    r(0, 46, W, 10, '#2a1a14');
    r(26, 26, 36, 4, '#7a5a3a');
    for (let y = 30; y < 47; y++) r(28 + (y - 30) * 0.5, y, 32 - (y - 30), 1, y % 5 ? '#4a382c' : '#5e4636');
    r(28, 24, 32, 3, '#ffb03a');
    r(32, 24, 22, 1, '#fff0a0');
    r(56, 27, 3, 20, '#ff8a2a');
    r(57, 27, 1, 20, '#ffe08a');
    r(50, 47, 30, 3, '#ff7a1a');
    for (const [x, y, q] of [[12, 16, 11], [73, 12, 9]] as const) {
      for (let a = 0; a < 10; a++) r(x + Math.cos(a * 0.628) * q - 1.5, y + Math.sin(a * 0.628) * q - 1.5, 3, 3, '#a87038');
      for (let y2 = -q; y2 <= q; y2++) {
        const w = Math.sqrt(q * q - y2 * y2);
        r(x - w, y + y2, w * 2, 1, y2 < -q * 0.4 ? '#d89a50' : '#a87038');
      }
      r(x - 3, y - 3, 6, 6, '#2a1810');
    }
  } else {
    arco(44, 47, 22, 42, '#0c1218');
    for (let y = 9; y < 47; y++) {
      const w = y < 27 ? Math.sqrt(Math.max(0, 19 * 19 - (27 - y) ** 2)) : 19;
      r(44 - w, y, w * 2, 1, y % 8 === 0 ? '#5a3c1c' : '#8a5e2c');
    }
    r(43, 8, 2, 39, '#3c2814');
    r(37, 21, 14, 14, '#c88c42');
    r(39, 23, 10, 10, '#5a3c1c');
    r(42, 24, 4, 4, '#9fe8ff');
    r(43, 27, 2, 5, '#9fe8ff');
    for (const x of [30, 57]) for (const y of [18, 30, 42]) r(x, y, 2, 2, '#e0ac60');
    r(0, 47, W, 9, '#222c36');
    for (let x = 0; x < W; x += 14) r(x, 47, 13, 1, '#48586a');
  }
  if (!aperto) {
    const im = g.getImageData(0, 0, W, H);
    for (let i = 0; i < im.data.length; i += 4) {
      const v = im.data[i] * 0.3 + im.data[i + 1] * 0.55 + im.data[i + 2] * 0.15;
      im.data[i] = v * 0.5;
      im.data[i + 1] = v * 0.52;
      im.data[i + 2] = v * 0.6;
    }
    g.putImageData(im, 0, 0);
  }
  const url = c.toDataURL();
  quadri.set(k, url);
  return url;
}

export function sottoDialog(parent: HTMLElement, p: Profile, o: { giorni: number; scendi(n: number): void; onClose(): void }) {
  const close = () => {
    box.remove();
    window.removeEventListener('keydown', onKey, true);
    o.onClose();
  };
  const onKey = (e: KeyboardEvent) => {
    if (e.key !== 'Escape') return;
    e.preventDefault();
    e.stopPropagation();
    close();
  };
  window.addEventListener('keydown', onKey, true);
  // il pulsante in evidenza è il piano aperto più profondo
  const ultimo = SOTTO.reduce((a, s) => (chiuso(p, s.n) ? a : s.n), 0);
  const carta = (s: Piano) => {
    const no = chiuso(p, s.n);
    const preso = !!p.sotto?.sigilli.includes(s.n) || (s.n === 4 && p.bosses.includes('boss-custode'));
    return h(
      'div',
      { class: `so-card${no ? ' chiusa' : ''}`, style: { '--c': s.color } },
      h('div', { class: 'so-pic' }, h('img', { src: quadro(s.id, !no), alt: '' }), preso ? h('span', { class: 'so-sig' }, s.n === 4 ? 'Custode' : 'Sigillo') : null),
      h('h3', null, h('small', null, `Piano ${s.n} · livello ${s.tier}`), s.name),
      h('p', null, no ? [pxIcon('lucchetto'), ' ', no] : s.desc),
      h('button', { class: `btn${s.n === ultimo ? ' primary' : ''}`, type: 'button', disabled: !!no, onclick: () => (play('tap'), close(), o.scendi(s.n)) }, no ? 'Chiuso' : 'Scendi'),
    );
  };
  const box = h(
    'div',
    { class: 'modal-back' },
    h(
      'div',
      { class: 'modal sotto-modal', role: 'dialog', 'aria-label': 'Il pozzo dei Fondatori' },
      h('header', { class: 'so-head' }, h('h2', null, 'Il pozzo dei Fondatori'), h('small', null, o.giorni === 1 ? 'Domani le stanze si spostano' : `Le stanze si spostano fra ${o.giorni} giorni`), h('button', { class: 'icon-btn so-close', type: 'button', 'aria-label': 'Chiudi', onclick: close }, '×')),
      h('div', { class: 'so-row' }, ...SOTTO.map(carta)),
    ),
  );
  parent.append(box);
}
