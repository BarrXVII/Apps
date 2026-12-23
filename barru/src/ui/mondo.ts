// Finestre del mondo: la mappa del tesoro strappata (disegnata dal terreno vero) e il posto segreto
// trovato. Layout fisso anche sul telefono in orizzontale: niente scorrimento.
import { REGIONS } from '../game/overworld';
import { SK, type Sketch } from '../game/treasure';
import { play } from '../audio';
import { h } from './dom';

function hash(x: number, y: number, s: number): number {
  let v = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 1442695041)) | 0;
  v = Math.imul(v ^ (v >>> 13), 1274126177);
  return ((v ^ (v >>> 16)) >>> 0) / 4294967296;
}

/**
 * Disegna la mappa strappata: pergamena macchiata, bordi strappati, inchiostro seppia per alberi,
 * rocce, case e strade, l'acqua a onde, una rosa dei venti e la croce rossa sul tesoro.
 */
export function drawSketch(cv: HTMLCanvasElement, sk: Sketch, seed: number) {
  const S = 240;
  cv.width = cv.height = S;
  const g = cv.getContext('2d')!;
  const pad = 18;
  const cell = (S - pad * 2) / sk.size;
  // bordo strappato: un poligono irregolare
  const edge: [number, number][] = [];
  const N = 44;
  for (let i = 0; i < N; i++) {
    const t = i / N;
    const side = Math.floor(t * 4);
    const f = (t * 4) % 1;
    const j = (hash(i, seed, 3) - 0.5) * 12 + (hash(i, seed, 4) < 0.15 ? 9 : 0);
    const a = 8 + j;
    const p: [number, number] =
      side === 0 ? [f * S, a] : side === 1 ? [S - a, f * S] : side === 2 ? [S - f * S, S - a] : [a, S - f * S];
    edge.push(p);
  }
  g.save();
  g.beginPath();
  edge.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.closePath();
  g.fillStyle = '#d8c191';
  g.fill();
  g.clip();
  // macchie e fibre della pergamena
  for (let i = 0; i < 900; i++) {
    const x = hash(i, seed, 5) * S;
    const y = hash(i, seed, 6) * S;
    g.fillStyle = hash(i, seed, 7) < 0.5 ? 'rgba(120,80,30,0.08)' : 'rgba(255,240,200,0.12)';
    g.fillRect(x, y, 2 + hash(i, seed, 8) * 5, 1 + hash(i, seed, 9) * 3);
  }
  const grd = g.createRadialGradient(S / 2, S / 2, S * 0.2, S / 2, S / 2, S * 0.7);
  grd.addColorStop(0, 'rgba(0,0,0,0)');
  grd.addColorStop(1, 'rgba(90,50,10,0.45)');
  g.fillStyle = grd;
  g.fillRect(0, 0, S, S);

  const ink = '#4a2e14';
  const at = (x: number, y: number) => sk.cells[y * sk.size + x];
  for (let y = 0; y < sk.size; y++)
    for (let x = 0; x < sk.size; x++) {
      const c = at(x, y);
      const px = pad + x * cell;
      const py = pad + y * cell;
      const r = hash(x, y, seed);
      if (c === SK.ACQUA) {
        g.fillStyle = 'rgba(40,80,110,0.28)';
        g.fillRect(px, py, cell + 0.5, cell + 0.5);
        if ((x + y * 3) % 4 === 0) {
          g.strokeStyle = 'rgba(30,60,90,0.7)';
          g.lineWidth = 1;
          g.beginPath();
          g.moveTo(px, py + cell * 0.6);
          g.quadraticCurveTo(px + cell * 0.5, py + cell * 0.2, px + cell, py + cell * 0.6);
          g.stroke();
        }
      } else if (c === SK.STRADA) {
        g.fillStyle = 'rgba(120,80,40,0.35)';
        g.fillRect(px, py, cell + 0.5, cell + 0.5);
        g.fillStyle = ink;
        if ((x + y) % 2 === 0) g.fillRect(px + cell * 0.4, py + cell * 0.4, 1.5, 1.5);
      } else if (c === SK.ALBERO) {
        if (r < 0.75) {
          g.fillStyle = 'rgba(60,70,30,0.55)';
          g.beginPath();
          g.moveTo(px + cell / 2, py - cell * 0.2);
          g.lineTo(px + cell * 1.05, py + cell);
          g.lineTo(px - cell * 0.05, py + cell);
          g.closePath();
          g.fill();
          g.strokeStyle = ink;
          g.lineWidth = 0.8;
          g.stroke();
        }
      } else if (c === SK.ROCCIA) {
        g.fillStyle = 'rgba(70,60,50,0.55)';
        g.beginPath();
        g.arc(px + cell / 2, py + cell / 2, cell * (0.35 + r * 0.2), 0, Math.PI * 2);
        g.fill();
      } else if (c === SK.EDIFICIO) {
        g.fillStyle = 'rgba(110,40,20,0.55)';
        g.fillRect(px, py, cell + 0.5, cell + 0.5);
        g.strokeStyle = ink;
        g.lineWidth = 0.8;
        g.strokeRect(px + 0.5, py + 0.5, cell - 1, cell - 1);
      } else if (c === SK.RECINTO) {
        g.fillStyle = ink;
        g.fillRect(px + cell * 0.3, py + cell * 0.3, cell * 0.4, cell * 0.4);
      } else if (r < 0.05) {
        // ciuffi d'erba a tratti
        g.strokeStyle = 'rgba(74,46,20,0.5)';
        g.lineWidth = 0.8;
        g.beginPath();
        g.moveTo(px + 2, py + cell);
        g.lineTo(px + 3, py + cell * 0.4);
        g.moveTo(px + 5, py + cell);
        g.lineTo(px + 5, py + cell * 0.5);
        g.stroke();
      }
    }
  // passi tratteggiati verso la croce, da un bordo
  const tx = pad + (sk.cx + 0.5) * cell;
  const ty = pad + (sk.cy + 0.5) * cell;
  g.setLineDash([4, 4]);
  g.strokeStyle = 'rgba(140,30,20,0.8)';
  g.lineWidth = 1.5;
  g.beginPath();
  g.moveTo(pad + 6, S - pad - 6);
  g.quadraticCurveTo(S * 0.25, ty, tx - 8, ty + 6);
  g.stroke();
  g.setLineDash([]);
  // la croce
  g.strokeStyle = '#b01e14';
  g.lineWidth = 4;
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(tx - 8, ty - 8);
  g.lineTo(tx + 8, ty + 8);
  g.moveTo(tx + 8, ty - 8);
  g.lineTo(tx - 8, ty + 8);
  g.stroke();
  // rosa dei venti
  const rx = S - pad - 16;
  const ry = pad + 16;
  g.fillStyle = ink;
  g.beginPath();
  g.moveTo(rx, ry - 13);
  g.lineTo(rx + 4, ry);
  g.lineTo(rx, ry + 13);
  g.lineTo(rx - 4, ry);
  g.closePath();
  g.fill();
  g.beginPath();
  g.moveTo(rx - 11, ry);
  g.lineTo(rx, ry + 3);
  g.lineTo(rx + 11, ry);
  g.lineTo(rx, ry - 3);
  g.closePath();
  g.fill();
  g.font = 'bold 11px serif';
  g.textAlign = 'center';
  g.fillText('N', rx, ry - 16);
  g.restore();
  // ombra del bordo strappato
  g.strokeStyle = 'rgba(70,40,10,0.7)';
  g.lineWidth = 2;
  g.beginPath();
  edge.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.closePath();
  g.stroke();
}

export interface TornMap {
  idx: number;
  sketch: Sketch;
  hint: string;
}

/** La mappa strappata (o le mappe, sfogliabili con le frecce). `first` dice quale mostrare. */
export function tornMapDialog(parent: HTMLElement, maps: TornMap[], first: number, title: string, onClose: () => void) {
  let i = Math.max(0, maps.findIndex((m) => m.idx === first));
  const cv = h('canvas', { class: 'tm-canvas', width: 240, height: 240 });
  const reg = h('small', { class: 'tm-region' });
  const hint = h('p', { class: 'tm-hint' });
  const count = h('span', { class: 'tm-count' });
  const prev = h('button', { class: 'btn tiny', type: 'button', 'aria-label': 'Mappa precedente', onclick: () => go(-1) }, '‹');
  const next = h('button', { class: 'btn tiny', type: 'button', 'aria-label': 'Mappa successiva', onclick: () => go(1) }, '›');
  const render = () => {
    const m = maps[i];
    drawSketch(cv, m.sketch, m.idx * 31 + 7);
    reg.textContent = REGIONS[m.sketch.region].name;
    hint.textContent = `«${m.hint}»`;
    count.textContent = maps.length > 1 ? `${i + 1} / ${maps.length}` : '';
    prev.hidden = next.hidden = maps.length < 2;
    cv.classList.remove('tm-in');
    void cv.offsetWidth;
    cv.classList.add('tm-in');
  };
  const go = (k: number) => {
    i = (i + k + maps.length) % maps.length;
    play('carta');
    render();
  };
  let closed = false;
  const close = () => {
    if (closed) return;
    closed = true;
    window.removeEventListener('keydown', onKey, true);
    box.remove();
    onClose();
  };
  const onKey = (e: KeyboardEvent) => {
    const k = e.key.toLowerCase();
    if (k === 'escape' || k === 'enter' || k === ' ' || k === 'f') {
      e.preventDefault();
      e.stopPropagation();
      close();
    } else if (k === 'arrowleft' && maps.length > 1) go(-1);
    else if (k === 'arrowright' && maps.length > 1) go(1);
  };
  const box = h(
    'div',
    { class: 'modal-back' },
    h(
      'div',
      { class: 'modal torn-map', role: 'dialog', 'aria-label': title },
      h('button', { class: 'icon-btn close', type: 'button', 'aria-label': 'Chiudi', onclick: close }, '×'),
      h('div', { class: 'tm-art' }, cv),
      h(
        'div',
        { class: 'tm-side' },
        h('h2', null, title),
        reg,
        hint,
        h('p', { class: 'tm-tip' }, 'Vai sul posto e premi «Scava» dove c’è la croce. Le mappe si rivedono dal Diario (Tesori); sulla mappa del mondo c’è la zona cerchiata.'),
        h('div', { class: 'tm-nav' }, prev, count, next),
        h('button', { class: 'btn primary wide', type: 'button', onclick: close }, 'Andiamo!'),
      ),
    ),
  );
  window.addEventListener('keydown', onKey, true);
  parent.append(box);
  play('strappo');
  render();
}

/** Posto segreto trovato: nome, storia e cosa c'era. */
export function secretDialog(parent: HTMLElement, name: string, lore: string, gifts: string[], onClose: () => void) {
  let closed = false;
  const close = () => {
    if (closed) return;
    closed = true;
    window.removeEventListener('keydown', onKey, true);
    box.remove();
    onClose();
  };
  const onKey = (e: KeyboardEvent) => {
    const k = e.key.toLowerCase();
    if (k === 'escape' || k === 'enter' || k === ' ' || k === 'f') {
      e.preventDefault();
      e.stopPropagation();
      close();
    }
  };
  const box = h(
    'div',
    { class: 'modal-back' },
    h(
      'div',
      { class: 'modal small secret-found', role: 'dialog', 'aria-label': 'Luogo segreto' },
      h('div', { class: 'sf-rune', 'aria-hidden': 'true' }, '◇'),
      h('small', { class: 'sf-kind' }, 'Luogo segreto scoperto'),
      h('h2', null, name),
      h('p', { class: 'sf-lore' }, lore),
      h('div', { class: 'sf-gifts' }, ...gifts.map((g) => h('span', null, g))),
      h('button', { class: 'btn primary wide', type: 'button', onclick: close }, 'Meraviglioso'),
    ),
  );
  window.addEventListener('keydown', onKey, true);
  parent.append(box);
}
