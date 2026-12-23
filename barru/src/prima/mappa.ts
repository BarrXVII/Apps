// La carta della valle: inchiostro su carta, disegnata dalla mappa vera. Sulla destra il luogo toccato.
// Serve anche per viaggiare fra gli Archi accesi.
import { h } from '../ui/dom';
import { play } from '../audio';
import { G, O, REGIONS, type OverworldData } from '../game/overworld';

export interface Voce {
  id: string;
  x: number;
  z: number;
  nome: string;
  tipo: 'borgo' | 'capitale' | 'missione' | 'altra' | 'boss' | 'vinto' | 'luogo';
  testo: string;
  /** l'Arco del viaggio di questo borgo: acceso, spento */
  arco?: boolean;
}
export interface CartaHooks {
  io: { x: number; z: number; face: number };
  voci: Voce[];
  viaggia?: (v: Voce, chiudi: () => void) => void;
  chiudi(): void;
}

let fondo: { d: OverworldData; c: HTMLCanvasElement } | null = null;
const S = 4;

/** Il disegno di base: si fa una volta sola. */
export function base(d: OverworldData): HTMLCanvasElement {
  if (fondo?.d === d) return fondo.c;
  const c = document.createElement('canvas');
  c.width = d.w * S;
  c.height = d.h * S;
  const g = c.getContext('2d')!;
  const r = (x: number, y: number) => { const v = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return v - Math.floor(v); };
  g.fillStyle = '#ead9b0';
  g.fillRect(0, 0, c.width, c.height);
  // macchie della carta e tinta leggera di ogni zona
  for (let y = 0; y < d.h; y += 2)
    for (let x = 0; x < d.w; x += 2) {
      const i = y * d.w + x, t = d.ground[i];
      const scura = t === G.CENERE ? '#6b4a3a55' : r(x >> 4, y >> 4) > 0.55 ? '#c9b07a22' : null;
      if (scura) { g.fillStyle = scura; g.fillRect(x * S, y * S, 2 * S, 2 * S); }
    }
  // acqua: velo azzurro e onde a penna
  const acqua = new Path2D(), via = new Path2D();
  for (let y = 0; y < d.h; y++)
    for (let x = 0; x < d.w; x++) {
      const t = d.ground[y * d.w + x];
      if (t === G.ACQUA) acqua.moveTo(x * S + 5.6, y * S + 2), acqua.arc(x * S + 2, y * S + 2, 3.6, 0, 7), acqua.closePath();
      else if (t === G.SENTIERO || t === G.PONTE || t === G.PIAZZA) via.moveTo(x * S + 4.7, y * S + 2), via.arc(x * S + 2, y * S + 2, 2.7, 0, 7), via.closePath();
    }
  g.lineWidth = 3;
  g.strokeStyle = '#4e6f78';
  g.stroke(acqua);
  g.fillStyle = '#9db9b4';
  g.fill(acqua);
  g.lineWidth = 2;
  g.strokeStyle = '#8a683c';
  g.stroke(via);
  g.fillStyle = '#f6ebcb';
  g.fill(via);
  // boschi: un alberello ogni tanto, più fitti dove il bosco è fitto
  g.lineWidth = 1.4;
  for (let y = 3; y < d.h - 2; y += 5)
    for (let x = 3; x < d.w - 2; x += 5) {
      let n = 0, roc = 0;
      for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) {
        const o = d.obj[(y + b) * d.w + x + a];
        if (o === O.QUERCIA || o === O.ABETE || o === O.SECCO) n++;
        else if (o === O.ROCCIA || o === O.RUPE) roc++;
      }
      const px = (x + (r(x, y) - 0.5) * 3) * S, py = (y + (r(y, x) - 0.5) * 3) * S;
      if (n >= 3) {
        const m = 7 + Math.min(5, n);
        g.fillStyle = '#8c9a62';
        g.strokeStyle = '#4c4a28';
        g.beginPath();
        if (r(x, y * 3) > 0.45) { g.moveTo(px - m * 0.55, py + m * 0.5); g.lineTo(px, py - m); g.lineTo(px + m * 0.55, py + m * 0.5); g.closePath(); }
        else g.arc(px, py - m * 0.35, m * 0.62, 0, 7);
        g.fill(); g.stroke();
        g.beginPath(); g.moveTo(px, py + m * 0.45); g.lineTo(px, py + m * 0.85); g.stroke();
      } else if (roc >= 4) {
        g.strokeStyle = '#5a4a38';
        g.fillStyle = '#cbb68c';
        g.beginPath(); g.moveTo(px - 9, py + 5); g.lineTo(px - 2, py - 8); g.lineTo(px + 3, py - 2); g.lineTo(px + 6, py - 6); g.lineTo(px + 11, py + 5); g.closePath(); g.fill(); g.stroke();
      }
    }
  // case: tetti rossi, nere quelle bruciate
  for (const q of d.houses) {
    const x = q.x * S, y = q.y * S, w = q.w * S, a = q.h * S, stato = (q as { stato?: string | null }).stato;
    g.fillStyle = stato === 'bruciata' ? '#4a3a32' : stato ? '#a89878' : '#a8482e';
    g.strokeStyle = '#2a1d14';
    g.lineWidth = 1.6;
    g.fillRect(x, y, w, a); g.strokeRect(x, y, w, a);
    g.beginPath(); g.moveTo(x, y + a / 2); g.lineTo(x + w, y + a / 2); g.stroke();
  }
  // bordi consumati
  const v = g.createRadialGradient(c.width / 2, c.height / 2, c.height * 0.36, c.width / 2, c.height / 2, c.height * 0.72);
  v.addColorStop(0, '#6b451800'); v.addColorStop(1, '#6b4518aa');
  g.fillStyle = v;
  g.fillRect(0, 0, c.width, c.height);
  fondo = { d, c };
  return c;
}

const DIDA: Record<Voce['tipo'], string> = { borgo: 'Borgo', capitale: 'La città del Re', missione: 'La tua missione', altra: 'Qualcuno ti cerca', boss: 'Pericolo', vinto: 'Riposa in pace', luogo: 'Luogo scoperto' };

export function carta(ui: HTMLElement, d: OverworldData, k: CartaHooks) {
  const c = document.createElement('canvas');
  c.width = d.w * S;
  c.height = d.h * S;
  const g = c.getContext('2d')!;
  g.drawImage(base(d), 0, 0);
  const foglio = h('div', { class: 'mp-foglio', style: `aspect-ratio:${d.w}/${d.h}` }, c);
  const nota = h('div', { class: 'mp-nota' });
  const x = h('button', { class: 'tq-x', type: 'button', 'aria-label': 'Chiudi' }, '✕');
  const box = h('div', { class: 'modal-back tq-back' }, h('div', { class: 'tq mp', role: 'dialog', 'aria-label': 'Carta della valle' }, foglio, nota, x));
  const via = () => {
    window.removeEventListener('keydown', tasti, true);
    box.remove();
    play('tap');
    k.chiudi();
  };
  const tasti = (e: KeyboardEvent) => {
    if (e.key !== 'Escape' && e.key !== 'm') return;
    e.preventDefault();
    e.stopPropagation();
    via();
  };
  const segni = new Map<string, HTMLElement>();
  const mostra = (v: Voce | null) => {
    for (const [id, b] of segni) b.classList.toggle('scelto', id === v?.id);
    const figli: (HTMLElement | null)[] = v
      ? [
          h('small', null, DIDA[v.tipo]),
          h('h3', null, v.nome),
          h('p', null, v.testo),
          v.arco === undefined ? null : h('p', { class: 'mp-arco' }, v.arco ? 'L’Arco del viaggio è acceso.' : 'L’Arco del viaggio dorme. Raggiungilo a piedi per svegliarlo.'),
          v.arco && k.viaggia ? h('button', { class: 'tq-btn', type: 'button', onclick: () => k.viaggia!(v, via) }, 'Viaggia qui') : null,
        ]
      : [h('small', null, 'Carta della valle'), h('h3', null, 'La valle di Pietranera'), h('p', null, 'Tocca un luogo per leggere cosa ne sai.'), legenda()];
    nota.replaceChildren(...figli.filter((f): f is HTMLElement => !!f));
  };
  const legenda = () => h('ul', { class: 'mp-leg' }, ...([['missione', 'La tua missione'], ['altra', 'Qualcuno ti cerca'], ['arco', 'Arco acceso'], ['boss', 'Boss'], ['luogo', 'Luogo scoperto']] as const).map(([t, n]) => h('li', null, h('i', { class: `mp-i ${t}` }), n)));
  const at = (e: HTMLElement, px: number, pz: number) => {
    e.style.left = `${((px / d.w) * 100).toFixed(2)}%`;
    e.style.top = `${((pz / d.h) * 100).toFixed(2)}%`;
    foglio.append(e);
  };
  const ordine = ['luogo', 'vinto', 'boss', 'borgo', 'capitale', 'altra', 'missione'];
  for (const v of [...k.voci].sort((a, b) => ordine.indexOf(a.tipo) - ordine.indexOf(b.tipo))) {
    const borgo = v.tipo === 'borgo' || v.tipo === 'capitale';
    const b = h('button', { class: `mp-s ${v.tipo}`, type: 'button', 'aria-label': v.nome, onclick: () => (play('tap'), mostra(v)) }, borgo ? h('b', null, v.nome) : null, h('i', { class: `mp-i ${borgo ? (v.arco ? 'arco' : 'arco spento') : v.tipo}` }));
    segni.set(v.id, b);
    at(b, v.x, v.z);
  }
  const io = h('div', { class: 'mp-io', 'aria-label': 'Sei qui' }, h('i', { style: `transform:rotate(${Math.PI - k.io.face}rad)` }));
  at(io, k.io.x, k.io.z);
  x.addEventListener('click', via);
  box.addEventListener('pointerdown', (e) => e.stopPropagation());
  window.addEventListener('keydown', tasti, true);
  mostra(null);
  ui.append(box);
  play('tap');
}

/** Cosa si sa di ogni borgo. */
export const NOTE_BORGHI: Record<string, string> = {
  villaggio: 'Mura alte, mercato pieno, e un Re che non dorme. Quando la Nebbia è arrivata, il portone si è chiuso.',
  tollo: 'Dove sei nato. Nonna Berta tiene la luce accesa, lo stagno è sempre lo stesso.',
  mulini: 'I due mulini macinano ancora. Gente testarda, pane buono.',
  valchiara: 'Una sera a tavola, quattrocento piatti. La mattina dopo nessuno li ha lavati.',
  cadelponte: 'Chi va a nord passa di qui. Il ponte è l’unica cosa che la Nebbia non ha voluto.',
  santacroce: 'Il camposanto è più grande del paese. Il tuo maestro è rimasto a guardia.',
  borgobrace: 'È bruciato in una notte. I segni del fuoco vanno da fuori verso dentro.',
  malanome: 'Duecentosei nomi raschiati da un muro. Uno, qualcuno lo riscrive ogni mattina.',
  fontescura: 'La scuola aveva ventidue banchi. Il più lontano dei borghi, e il più zitto.',
};
export const nomeBorgo = (id: string) => REGIONS[id as keyof typeof REGIONS]?.name ?? id;
