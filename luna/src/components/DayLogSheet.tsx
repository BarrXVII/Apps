import { useState } from 'react';
import { saveLog } from '../lib/db';
import { formatLong, type ISODate } from '../lib/dates';
import { FLOWS, MOODS, SYMPTOM_GROUPS, type ChipGroup } from '../lib/options';
import ChipCatalog from './ChipCatalog';
import MeasuresEditor from './MeasuresEditor';
import { cleanMeasures, type MeasureKey } from '../lib/measures';

const MOOD_IDS = new Set(MOODS.map((m) => m.id));
const ALERT_IDS = new Set(SYMPTOM_GROUPS.flatMap((g) => g.items.filter((i) => i.alert).map((i) => i.id)));
const GROUPS: ChipGroup[] = [{ id: 'mood', title: 'Umore', emoji: '😊', open: true, items: MOODS }, ...SYMPTOM_GROUPS];
import type { DayLog, Flow, Measures } from '../lib/types';

export default function DayLogSheet(props: {
  date: ISODate;
  initial?: DayLog;
  onClose: () => void;
  groupPrefs?: Record<string, 'open' | 'closed' | 'hidden'>;
  onSaved: () => void;
  /** Ultimi valori segnati, come suggerimento. */
  lastMeasures?: Partial<Record<MeasureKey, number>>;
}) {
  const { date, initial, onClose, onSaved } = props;
  const [flow, setFlow] = useState<Flow | undefined>(initial?.flow);
  const [symptoms, setSymptoms] = useState<string[]>(initial?.symptoms ?? []);
  const [moods, setMoods] = useState<string[]>(initial?.moods ?? []);
  const [note, setNote] = useState(initial?.note ?? '');
  const [measures, setMeasures] = useState<Measures>(initial?.measures ?? {});

  const toggle = (list: string[], set: (l: string[]) => void, id: string) =>
    set(list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);

  async function save() {
    await saveLog({ date, flow, symptoms, moods, note: note.trim() || undefined, measures: cleanMeasures(measures) });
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

        {symptoms.some((s) => ALERT_IDS.has(s)) && (
          <div className="alert-card">
            <strong>⚠️ Parlane con un medico</strong>
            <span className="small">Dolore che non passa con gli antidolorifici o un flusso che costringe a cambiarsi ogni ora non sono da sopportare: un ginecologo può aiutarti. Se ti senti svenire o perdi molto sangue, chiama il 112.</span>
          </div>
        )}

        <ChipCatalog
          groups={GROUPS}
          prefs={props.groupPrefs}
          selected={new Set([...moods, ...symptoms])}
          onToggle={(id) => (MOOD_IDS.has(id) ? toggle(moods, setMoods, id) : toggle(symptoms, setSymptoms, id))}
        />

        <MeasuresEditor value={measures} onChange={setMeasures} last={props.lastMeasures ?? {}} />

        <section>
          <h3>Note</h3>
          <textarea value={note} onChange={(e) => setNote(e.target.value)} placeholder="Come ti senti oggi?" rows={3} />
        </section>

        <button className="btn primary wide" onClick={save}>Salva</button>
      </div>
    </div>
  );
}
