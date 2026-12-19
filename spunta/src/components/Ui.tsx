// Pezzi comuni delle schermate: intestazione di sezione e griglia di azioni rapide, per capire subito dove si fa cosa.
import type { ReactNode } from 'react';

export function Section({ icon, title, hint, action, id }: { icon: string; title: ReactNode; hint?: string; action?: { label: string; onClick: () => void }; id?: string }) {
  return (
    <div className="sec" id={id}>
      <div className="sec-head">
        <h2><span className="sec-ic" aria-hidden>{icon}</span>{title}</h2>
        {action && <button className="link" onClick={action.onClick}>{action.label}</button>}
      </div>
      {hint && <p className="sec-hint">{hint}</p>}
    </div>
  );
}

export interface QuickAction {
  id: string;
  emoji: ReactNode;
  label: string;
  sub?: string;
  badge?: string | number;
  color: string;
  onClick: () => void;
}

/** Riquadri grandi e colorati: un tocco, un'azione. */
export function Actions({ items, cols = 3 }: { items: QuickAction[]; cols?: 2 | 3 | 4 }) {
  return (
    <div className={`qa-grid c${cols}`}>
      {items.map((a) => (
        <button key={a.id} className="qa" onClick={a.onClick} style={{ ['--qa' as string]: a.color }}>
          {!!a.badge && <span className="qa-badge">{a.badge}</span>}
          <span className="qa-ic" aria-hidden>{a.emoji}</span>
          <b>{a.label}</b>
          {a.sub && <span className="qa-sub">{a.sub}</span>}
        </button>
      ))}
    </div>
  );
}
