import { useState } from 'react';
import type { Phase } from '../lib/cycle';
import { PHASES } from '../lib/phases';

export default function PhaseCard({ phase }: { phase: Phase }) {
  const [open, setOpen] = useState(false);
  const p = PHASES[phase];
  return (
    <div className="card phase-card" style={{ ["--phase-color" as string]: p.color }}>
      <button className="phase-head" onClick={() => setOpen(!open)} aria-expanded={open}>
        <span className="phase-emoji">{p.emoji}</span>
        <span>
          <strong>{p.name}</strong>
          <span className="muted block">{p.short}</span>
        </span>
        <span className="chev">{open ? '▴' : '▾'}</span>
      </button>
      {open && (
        <div className="phase-body">
          <h4>Cosa succede nel corpo</h4>
          <p>{p.body}</p>
          <h4>Cosa potresti notare</h4>
          <p>{p.feel}</p>
          <h4>Piccoli consigli</h4>
          <ul>
            {p.tips.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
