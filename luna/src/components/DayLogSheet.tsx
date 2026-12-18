import { useState } from 'react';
import { saveLog } from '../lib/db';
import { formatLong, type ISODate } from '../lib/dates';
import { FLOWS, MOODS, SYMPTOM_GROUPS } from '../lib/options';
import type { DayLog, Flow } from '../lib/types';

export default function DayLogSheet(props: {
  date: ISODate;
  initial?: DayLog;
  onClose: () => void;
  onSaved: () => void;
}) {
  const { date, initial, onClose, onSaved } = props;
  const [flow, setFlow] = useState<Flow | undefined>(initial?.flow);
  const [symptoms, setSymptoms] = useState<string[]>(initial?.symptoms ?? []);
  const [moods, setMoods] = useState<string[]>(initial?.moods ?? []);
  const [note, setNote] = useState(initial?.note ?? '');

  const toggle = (list: string[], set: (l: string[]) => void, id: string) =>
    set(list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);

  async function save() {
    await saveLog({ date, flow, symptoms, moods, note: note.trim() || undefined });
    onSaved();
  }

  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Annota la giornata">
        <div className="sheet-handle" />
        <header className="sheet-head">
          <button className="btn link" onClick={onClose}>Annulla</button>
          <strong>{formatLong(date)}</strong>
          <button className="btn link strong" onClick={save}>Salva</button>
        </header>

        <section>
          <h3>Flusso</h3>
          <div className="flow-row">
            {FLOWS.map((f) => (
              <button
                key={f.id}
                className={`flow-btn ${flow === f.id ? 'on' : ''}`}
                onClick={() => setFlow(flow === f.id ? undefined : f.id)}
              >
                <span className="drops">{f.drops === 0 ? '·' : '💧'.repeat(f.drops)}</span>
                {f.label}
              </button>
            ))}
          </div>
        </section>

        <section>
          <h3>Umore</h3>
          <div className="chips">
            {MOODS.map((m) => (
              <button key={m.id} className={`chip ${moods.includes(m.id) ? 'on' : ''}`} onClick={() => toggle(moods, setMoods, m.id)}>
                {m.emoji} {m.label}
              </button>
            ))}
          </div>
        </section>

        {SYMPTOM_GROUPS.map((g) => (
          <section key={g.title}>
            <h3>{g.title}</h3>
            <div className="chips">
              {g.items.map((s) => (
                <button key={s.id} className={`chip ${symptoms.includes(s.id) ? 'on' : ''}`} onClick={() => toggle(symptoms, setSymptoms, s.id)}>
                  {s.emoji} {s.label}
                </button>
              ))}
            </div>
          </section>
        ))}

        <section>
          <h3>Note</h3>
          <textarea value={note} onChange={(e) => setNote(e.target.value)} placeholder="Come ti senti oggi?" rows={3} />
        </section>

        <button className="btn primary wide" onClick={save}>Salva</button>
      </div>
    </div>
  );
}
