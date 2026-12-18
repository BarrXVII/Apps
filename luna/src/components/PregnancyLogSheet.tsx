import { useState } from 'react';
import { formatLong, type ISODate } from '../lib/dates';
import { MOODS } from '../lib/options';
import { PREG_ALERT_IDS, PREG_SYMPTOMS, WHEN_TO_CALL } from '../lib/pregnancy';
import type { PregnancyLog } from '../lib/types';

export default function PregnancyLogSheet(props: {
  date: ISODate;
  initial?: PregnancyLog;
  onClose: () => void;
  onSave: (l: PregnancyLog) => void;
}) {
  const { date, initial, onClose, onSave } = props;
  const [symptoms, setSymptoms] = useState<string[]>(initial?.symptoms ?? []);
  const [moods, setMoods] = useState<string[]>(initial?.moods ?? []);
  const [note, setNote] = useState(initial?.note ?? '');
  const toggle = (list: string[], set: (l: string[]) => void, id: string) =>
    set(list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
  const alert = symptoms.some((s) => PREG_ALERT_IDS.has(s));
  const save = () => onSave({ date, symptoms, moods, note: note.trim() || undefined });

  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Diario della gravidanza">
        <div className="sheet-handle" />
        <header className="sheet-head">
          <button className="btn link" onClick={onClose}>Annulla</button>
          <strong>{formatLong(date)}</strong>
          <button className="btn link strong" onClick={save}>Salva</button>
        </header>

        {alert && (
          <div className="alert-card">
            <strong>⚠️ Contatta subito chi ti segue o il pronto soccorso ostetrico</strong>
            <span className="small">Perdite di sangue o di liquido, dolore forte o meno movimenti del solito vanno sempre controllati, anche se poi è tutto a posto. In emergenza chiama il 112.</span>
          </div>
        )}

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

        {PREG_SYMPTOMS.map((g) => (
          <section key={g.title}>
            <h3>{g.title}</h3>
            <div className="chips">
              {g.items.map((s) => (
                <button
                  key={s.id}
                  className={`chip ${symptoms.includes(s.id) ? 'on' : ''} ${s.alert ? 'alert' : ''}`}
                  onClick={() => toggle(symptoms, setSymptoms, s.id)}
                >
                  {s.emoji} {s.label}
                </button>
              ))}
            </div>
          </section>
        ))}

        <section>
          <h3>Note</h3>
          <textarea value={note} onChange={(e) => setNote(e.target.value)} placeholder="Come state oggi tu e il bambino?" rows={3} />
        </section>

        <button className="btn primary wide" onClick={save}>Salva</button>
        <details className="muted small when-call">
          <summary>Quando chiamare subito</summary>
          <ul>{WHEN_TO_CALL.map((w) => <li key={w}>{w}</li>)}</ul>
        </details>
      </div>
    </div>
  );
}
