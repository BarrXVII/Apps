// Toast e celebrazioni per punti, capsule e livelli.
import { useEffect, useState } from 'react';
import { onFx, type Fx } from '../lib/store';
import { CAPSULE_INFO } from '../lib/rewards';
import { confetti, play } from '../lib/feel';

interface T { id: number; emoji: string; text: string }
let n = 0;

export function FxLayer() {
  const [items, setItems] = useState<T[]>([]);
  useEffect(
    () =>
      onFx((e: Fx) => {
        let t: Omit<T, 'id'> | null = null;
        if (e.type === 'capsule') t = { emoji: CAPSULE_INFO[e.capsule].emoji, text: `Capsula ${CAPSULE_INFO[e.capsule].label.toLowerCase()} · ${e.reason}` };
        else if (e.type === 'level') {
          t = { emoji: '🚀', text: `Livello ${e.level}! Capsula d’argento in regalo` };
          setTimeout(() => {
            play('level');
            confetti({ count: 140 });
          }, 50);
        } else if (e.type === 'toast') t = { emoji: e.emoji ?? '✨', text: e.text };
        else if (e.type === 'xp' && e.reason && e.xp >= 20) t = { emoji: '⚡', text: `+${e.xp} XP · ${e.reason}` };
        if (!t) return;
        const id = ++n;
        setItems((x) => [...x.slice(-2), { id, ...t! }]);
        setTimeout(() => setItems((x) => x.filter((i) => i.id !== id)), 2600);
      }),
    []
  );
  return (
    <div className="toasts" aria-live="polite">
      {items.map((t) => (
        <div key={t.id} className="toast"><span className="em">{t.emoji}</span><span>{t.text}</span></div>
      ))}
    </div>
  );
}
