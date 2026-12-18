import { useState } from 'react';
import { formatLong, type ISODate } from '../lib/dates';
import { MOODS, type ChipGroup } from '../lib/options';
import ChipCatalog from './ChipCatalog';

import { PREG_ALERT_IDS, PREG_SYMPTOMS, WHEN_TO_CALL } from '../lib/pregnancy';
import type { PregnancyLog } from '../lib/types';

const MOOD_IDS = new Set(MOODS.map((m) => m.id));
const GROUPS: ChipGroup[] = [{ id: 'mood', title: 'Umore', emoji: '😊', open: true, items: MOODS }, ...PREG_SYMPTOMS];

export default function PregnancyLogSheet(props: {
  date: ISODate;
  initial?: PregnancyLog;
  onClose: () => void;
  groupPrefs?: Record<string, 'open' | 'closed' | 'hidden'>;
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

        <ChipCatalog
          groups={GROUPS}
          prefs={props.groupPrefs}
          selected={new Set([...moods, ...symptoms])}
          onToggle={(id) => (MOOD_IDS.has(id) ? toggle(moods, setMoods, id) : toggle(symptoms, setSymptoms, id))}
        />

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
