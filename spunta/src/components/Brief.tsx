// "Oggi in 10 secondi": alla prima apertura del giorno, la giornata in un colpo d'occhio. Si chiude da solo.
import { useEffect, useRef, useState } from 'react';
import { getState, toast, updateSettings, useStore } from '../lib/store';
import { briefLines, greeting } from '../lib/brief';
import { parrot } from '../lib/fun';
import { today } from '../lib/dates';
import { PippoBird } from './Pippo';
import type { Nav } from '../App';

const KEY = 'spunta-brief-day';
const SECONDS = 10;

/** Va mostrato oggi? (attivo, e non ancora visto oggi) */
export function briefDue() {
  try {
    return getState().core.settings.brief && localStorage.getItem(KEY) !== today();
  } catch {
    return false;
  }
}
const markSeen = () => {
  try {
    localStorage.setItem(KEY, today());
  } catch {
    /* */
  }
};

export function Brief({ nav, onClose }: { nav: Nav; onClose: () => void }) {
  const s = useStore();
  const t = today();
  const now = new Date();
  const [lines] = useState(() => briefLines(s, t, now));
  const [hold, setHold] = useState(false);
  const words = s.core.pet?.words ?? [];
  const [line] = useState(() => (words.length ? parrot(words[Math.floor(Math.random() * words.length)]) : 'Ecco la tua giornata in 10 secondi!'));
  const g = greeting(s.core.name, t, now.getHours());
  const left = useRef(SECONDS * 1000);
  const [, tick] = useState(0);

  useEffect(() => markSeen(), []);
  useEffect(() => {
    if (hold) return;
    let last = performance.now();
    const i = setInterval(() => {
      const n = performance.now();
      left.current -= n - last;
      last = n;
      tick((x) => x + 1);
      if (left.current <= 0) onClose();
    }, 100);
    return () => clearInterval(i);
  }, [hold, onClose]);

  const go = (l: (typeof lines)[number]) => {
    if (!l.go) return;
    onClose();
    if (l.go.game) nav.game(l.go.game);
    else if (l.go.tab) nav.tab(l.go.tab, l.go.view);
  };

  return (
    <div className="brief" role="dialog" aria-modal="true" aria-label="Oggi in 10 secondi" onPointerDown={() => setHold(true)} onPointerUp={() => setHold(false)} onPointerCancel={() => setHold(false)}>
      <div className="brief-card">
        <div className="brief-bar"><i style={{ width: `${Math.max(0, (left.current / (SECONDS * 1000)) * 100)}%` }} /></div>
        <div className="row" style={{ gap: 10, alignItems: 'flex-end' }}>
          <PippoBird size={62} wear={s.core.wear.on} mood="happy" talking idle={false} />
          <div className="grow col" style={{ gap: 2 }}>
            <span className="tiny muted">⚡ Oggi in 10 secondi · {g.date}</span>
            <h2 style={{ margin: 0 }}>{g.hi}</h2>
            <span className="small brief-say">{line}</span>
          </div>
        </div>
        <ul className="brief-list">
          {lines.map((l, i) => (
            <li key={l.id} style={{ animationDelay: `${0.08 * i}s` }}>
              <button className={`brief-line ${l.warn ? 'warn' : ''}`} disabled={!l.go} onClick={(e) => { e.stopPropagation(); go(l); }}>
                <span className="em">{l.emoji}</span>
                <span className="grow">{l.text}</span>
                {l.go && <span className="muted">›</span>}
              </button>
            </li>
          ))}
        </ul>
        <div className="row between">
          <button className="link tiny" onClick={() => { updateSettings({ brief: false }); onClose(); toast('Puoi riattivarlo nelle impostazioni', '⚡'); }}>Non mostrarlo più</button>
          <button className="btn primary" onClick={onClose}>Ho capito 👍</button>
        </div>
        <span className="tiny muted" style={{ textAlign: 'center' }}>Tieni premuto per fermarlo</span>
      </div>
    </div>
  );
}
