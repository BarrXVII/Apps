import { useState } from 'react';
import { MEASURES, SLEEP_QUALITY, measureDef, parseMeasure, type MeasureKey } from '../lib/measures';
import type { Measures } from '../lib/types';

const toText = (_k: MeasureKey, v?: number) => (v === undefined ? '' : String(v).replace('.', ','));

/** Sezione "Misure" del foglio Annota: valori scritti a mano o con i pulsanti − e +. */
export default function MeasuresEditor({ value, onChange, last }: { value: Measures; onChange: (m: Measures) => void; last: Partial<Record<MeasureKey, number>> }) {
  const [open, setOpen] = useState(() => Object.keys(value).length > 0);
  const [text, setText] = useState<Record<MeasureKey, string>>(() => ({
    temp: toText('temp', value.temp),
    weight: toText('weight', value.weight),
    sleep: toText('sleep', value.sleep),
    activity: toText('activity', value.activity),
  }));
  const [bad, setBad] = useState<Set<MeasureKey>>(new Set());

  const setField = (k: MeasureKey, raw: string) => {
    setText((t) => ({ ...t, [k]: raw }));
    const v = parseMeasure(k, raw);
    const b = new Set(bad);
    if (raw.trim() && v === undefined) b.add(k);
    else b.delete(k);
    setBad(b);
    onChange({ ...value, [k]: v });
  };

  const bump = (k: MeasureKey, dir: 1 | -1) => {
    const d = measureDef(k);
    const base = value[k] ?? last[k] ?? (k === 'temp' ? 36.5 : k === 'weight' ? 60 : k === 'sleep' ? 7 : 0);
    const v = Math.round(Math.min(d.max, Math.max(d.min, (value[k] === undefined ? base : base + dir * d.step))) * 100) / 100;
    setField(k, toText(k, v));
  };

  const filled = MEASURES.filter((m) => value[m.key] !== undefined).length + (value.sleepQ ? 1 : 0);

  return (
    <section className={`cat-group measures ${open ? 'open' : ''}`}>
      <button className="cat-head" onClick={() => setOpen(!open)} aria-expanded={open}>
        <span className="cat-emoji" aria-hidden>📏</span>
        <h3>Misure</h3>
        {filled > 0 && <span className="cat-count">{filled}</span>}
        <span className="cat-arrow" aria-hidden>⌄</span>
      </button>
      {open && (
        <div className="measure-list">
          {MEASURES.map((m) => (
            <div key={m.key} className={`measure-row ${bad.has(m.key) ? 'bad' : ''}`}>
              <label htmlFor={`m-${m.key}`}>
                <span className="m-emoji">{m.emoji}</span>
                <span>
                  <strong>{m.label}</strong>
                  <span className="block small muted">{bad.has(m.key) ? `Tra ${m.min} e ${m.max} ${m.unit}` : m.hint}</span>
                </span>
              </label>
              <div className="m-input">
                <button className="icon-btn sm" onClick={() => bump(m.key, -1)} aria-label={`${m.label} meno`}>−</button>
                <input
                  id={`m-${m.key}`}
                  inputMode="decimal"
                  value={text[m.key]}
                  placeholder={last[m.key] !== undefined ? toText(m.key, last[m.key]) : '—'}
                  onChange={(e) => setField(m.key, e.target.value)}
                />
                <span className="m-unit">{m.unit}</span>
                <button className="icon-btn sm" onClick={() => bump(m.key, 1)} aria-label={`${m.label} più`}>+</button>
              </div>
            </div>
          ))}
          <div className="measure-row">
            <span className="lbl">
              <span className="m-emoji">🛌</span>
              <strong>Qualità del sonno</strong>
            </span>
            <div className="sleepq">
              {SLEEP_QUALITY.map((q) => (
                <button
                  key={q.v}
                  className={value.sleepQ === q.v ? 'on' : ''}
                  onClick={() => onChange({ ...value, sleepQ: value.sleepQ === q.v ? undefined : q.v })}
                  aria-label={q.label}
                  title={q.label}
                >
                  {q.emoji}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
