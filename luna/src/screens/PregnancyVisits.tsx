import { useState } from 'react';
import { CHECKLIST, PREG_DISCLAIMER, pregnancyStatus, trimesterOf, TRIMESTERS } from '../lib/pregnancy';
import { formatShort } from '../lib/dates';
import type { ChecklistEntry, Pregnancy } from '../lib/types';

export default function PregnancyVisits({ pregnancy: p, onChange }: { pregnancy: Pregnancy; onChange: (p: Pregnancy) => void }) {
  const st = pregnancyStatus(p);
  const [open, setOpen] = useState<string | null>(null);
  const done = CHECKLIST.filter((c) => p.checklist[c.id]?.done).length;

  const set = (id: string, patch: Partial<ChecklistEntry>) =>
    onChange({ ...p, checklist: { ...p.checklist, [id]: { ...(p.checklist[id] ?? { done: false }), ...patch } } });

  return (
    <div className="visits">
      <header className="top">
        <div>
          <span className="eyebrow">Percorso nascita</span>
          <h1 className="display">Visite ed esami</h1>
        </div>
        <div className="progress-pill display">
          {done}/{CHECKLIST.length}
        </div>
      </header>
      <p className="muted small">
        Il percorso tipico in Italia: molti esami sono gratuiti con l'impegnativa del medico o del consultorio. Chi ti segue può prescriverne altri o in tempi diversi.
      </p>

      {([1, 2, 3] as const).map((tri) => (
        <div key={tri} className="card">
          <h3>
            {TRIMESTERS[tri].name} <span className="muted small">· {TRIMESTERS[tri].range}</span>
          </h3>
          {CHECKLIST.filter((c) => trimesterOf(c.weeks[0]) === tri).map((c) => {
            const e = p.checklist[c.id];
            const now = !e?.done && st.currentWeek >= c.weeks[0] && st.currentWeek <= c.weeks[1];
            const late = !e?.done && st.currentWeek > c.weeks[1] && !c.ifNeeded;
            return (
              <div key={c.id} className={`check-item ${e?.done ? 'done' : ''} ${now ? 'now' : ''}`}>
                <div className="check-row">
                  <button
                    className={`check-box ${e?.done ? 'on' : ''}`}
                    aria-label={e?.done ? 'Segna da fare' : 'Segna come fatto'}
                    onClick={() => set(c.id, { done: !e?.done })}
                  >
                    {e?.done ? '✓' : ''}
                  </button>
                  <button className="check-text" onClick={() => setOpen(open === c.id ? null : c.id)}>
                    <strong>{c.title}</strong>
                    <span className="muted small block">
                      {c.weeks[0] === c.weeks[1] ? `Settimana ${c.weeks[0]}` : `Settimane ${c.weeks[0]}–${c.weeks[1]}`}
                      {c.ifNeeded && ' · se indicato'}
                      {e?.date && ` · ${formatShort(e.date)}`}
                    </span>
                  </button>
                  {now && <span className="tag">ora</span>}
                  {late && <span className="tag soft">da fare</span>}
                </div>
                {open === c.id && (
                  <div className="check-detail">
                    <p className="small">{c.desc}</p>
                    <label className="field">
                      <span>Data (prenotata o fatta)</span>
                      <input type="date" className="date-input" value={e?.date ?? ''} onChange={(ev) => set(c.id, { date: ev.target.value || undefined })} />
                    </label>
                    <label className="field">
                      <span>Note e risultati</span>
                      <textarea rows={2} defaultValue={e?.note ?? ''} onBlur={(ev) => set(c.id, { note: ev.target.value.trim() || undefined })} placeholder="Es. tutto nella norma, prossimo controllo…" />
                    </label>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ))}
      <p className="disclaimer">{PREG_DISCLAIMER}</p>
    </div>
  );
}
