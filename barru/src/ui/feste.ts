// Minigiochi delle feste: la danza del Disgelo (tocchi a tempo) e la gara della zucca gigante.
// Finestre ferme sullo schermo, niente scorrimento; tastiera e tocco.
import { h } from './dom';
import { play } from '../audio';
import { DANCE_GOAL, DANCE_STEPS, danceBeats, danceHit, heaviest, type Pumpkin } from '../game/feste';

/**
 * La danza: i fiori scendono lungo la corsia e vanno toccati (o Spazio) quando passano nel cerchio.
 * `onDone` riceve i passi giusti.
 */
export function danceGame(parent: HTMLElement, seed: number, onDone: (score: number) => void) {
  const beats = danceBeats(seed, 2.4);
  const LEAD = 1.6; // secondi di discesa di un fiore
  const taken = new Set<number>();
  const missed = new Set<number>();
  let score = 0;
  let t0 = performance.now();
  let raf = 0;
  let ended = false;
  const lane = h('div', { class: 'dance-lane' });
  const ring = h('div', { class: 'dance-ring' });
  const counter = h('b', { class: 'dance-score' }, `0 / ${DANCE_GOAL}`);
  const msg = h('div', { class: 'dance-msg' }, 'Pronti…');
  const flowers = beats.map((_, i) => {
    const f = h('i', { class: 'dance-flower', 'aria-hidden': 'true' }, ['❀', '✿', '❁'][i % 3]);
    lane.append(f);
    return f;
  });
  lane.append(ring, msg);
  const tap = (e?: Event) => {
    e?.preventDefault();
    if (ended) return;
    const now = (performance.now() - t0) / 1000;
    const i = danceHit(now, beats, taken);
    ring.classList.remove('hit', 'miss');
    void ring.offsetWidth;
    if (i >= 0) {
      taken.add(i);
      score++;
      flowers[i].classList.add('got');
      ring.classList.add('hit');
      msg.textContent = Math.abs(now - beats[i]) < 0.07 ? 'Perfetto!' : 'Bene!';
      play('moneta');
    } else {
      ring.classList.add('miss');
      msg.textContent = 'Fuori tempo!';
    }
    counter.textContent = `${score} / ${DANCE_GOAL}`;
  };
  const onKey = (e: KeyboardEvent) => {
    if (e.key === ' ' || e.key === 'Enter' || e.key.toLowerCase() === 'j') tap(e);
    else if (e.key === 'Escape') finish();
  };
  const box = h(
    'div',
    { class: 'modal-back' },
    h(
      'div',
      { class: 'modal small dance', role: 'dialog', 'aria-label': 'La danza del Disgelo' },
      h('h2', null, 'La danza del Disgelo'),
      h('p', { class: 'dance-tip' }, `Tocca quando il fiore è nel cerchio · ${DANCE_STEPS} passi, ne servono ${DANCE_GOAL}`),
      h('div', { class: 'dance-stage', onpointerdown: tap }, lane),
      h('div', { class: 'dance-foot' }, counter, h('button', { class: 'btn', type: 'button', onclick: () => finish() }, 'Smetti')),
    ),
  );
  const finish = () => {
    if (ended) return;
    ended = true;
    cancelAnimationFrame(raf);
    window.removeEventListener('keydown', onKey, true);
    box.remove();
    onDone(score);
  };
  const step = () => {
    const now = (performance.now() - t0) / 1000;
    beats.forEach((b, i) => {
      const k = 1 - (b - now) / LEAD; // 0 in cima, 1 sul cerchio
      const f = flowers[i];
      const vis = k > -0.02 && k < 1.25 && !taken.has(i);
      f.style.opacity = vis ? String(Math.min(1, k * 4)) : '0';
      if (vis) f.style.top = `${(k * 78).toFixed(1)}%`;
      if (!taken.has(i) && !missed.has(i) && now > b + 0.2) {
        missed.add(i);
        msg.textContent = 'Mancato…';
      }
      // il battito: il cerchio pulsa quando un fiore ci arriva
      if (Math.abs(now - b) < 0.03) ring.classList.add('beat');
    });
    if (Math.floor(now * 10) % 3 === 0) ring.classList.remove('beat');
    if (now > beats[beats.length - 1] + 0.8) {
      msg.textContent = score >= DANCE_GOAL ? 'Che ballerino!' : 'Peccato…';
      cancelAnimationFrame(raf);
      setTimeout(finish, 900);
      return;
    }
    raf = requestAnimationFrame(step);
  };
  window.addEventListener('keydown', onKey, true);
  parent.append(box);
  t0 = performance.now();
  raf = requestAnimationFrame(step);
}

/** La gara della zucca gigante: tre zucche, si sceglie la più pesante. */
export function pumpkinContest(parent: HTMLElement, list: Pumpkin[], onPick: (won: boolean, picked: number) => void) {
  const best = heaviest(list);
  let picked = -1;
  const cards = list.map((p, i) =>
    h(
      'button',
      {
        class: 'btn pumpkin-card',
        type: 'button',
        onclick: () => choose(i),
      },
      h('span', { class: 'pumpkin-ico', 'aria-hidden': 'true' }, '●'),
      h('b', null, `La zucca di ${p.farmer}`),
      h('span', null, p.look),
      h('em', { class: 'pumpkin-kg' }, '? kg'),
    ),
  );
  const result = h('p', { class: 'pumpkin-result' }, 'Quale pesa di più? Guarda bene e scegli.');
  const closeBtn = h('button', { class: 'btn primary', type: 'button', hidden: true, onclick: () => close() }, 'Continua');
  const box = h(
    'div',
    { class: 'modal-back' },
    h('div', { class: 'modal small pumpkins', role: 'dialog', 'aria-label': 'La gara della zucca gigante' }, h('h2', null, 'La gara della zucca gigante'), h('div', { class: 'pumpkin-row' }, ...cards), result, closeBtn),
  );
  const choose = (i: number) => {
    if (picked >= 0) return;
    picked = i;
    play('tap');
    cards.forEach((c, j) => {
      c.setAttribute('disabled', '');
      c.querySelector('.pumpkin-kg')!.textContent = `${list[j].kg} kg`;
      c.classList.toggle('best', j === best);
      c.classList.toggle('mine', j === i);
    });
    result.textContent = i === best ? `Giusto! La zucca di ${list[i].farmer} pesa ${list[i].kg} kg: la più grossa della festa!` : `Peccato! Vince la zucca di ${list[best].farmer}, ${list[best].kg} kg.`;
    play(i === best ? 'vittoria' : 'scappato');
    closeBtn.hidden = false;
    closeBtn.focus();
  };
  const close = () => {
    window.removeEventListener('keydown', onKey, true);
    box.remove();
    onPick(picked === best, picked);
  };
  const onKey = (e: KeyboardEvent) => {
    if (picked < 0 && ['1', '2', '3'].includes(e.key)) choose(Number(e.key) - 1);
    else if (picked >= 0 && (e.key === 'Enter' || e.key === 'Escape' || e.key === ' ')) {
      e.preventDefault();
      close();
    }
  };
  window.addEventListener('keydown', onKey, true);
  parent.append(box);
}
