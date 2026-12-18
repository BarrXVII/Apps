import { useState } from 'react';
import { saveSettings } from '../lib/db';
import { DEFAULT_SETTINGS } from '../lib/types';
import { addDays, today } from '../lib/dates';
import Stepper from '../components/Stepper';

export default function Onboarding({ onDone }: { onDone: () => void }) {
  const [step, setStep] = useState(0);
  const [lastStart, setLastStart] = useState<string>(addDays(today(), -10));
  const [unknownDate, setUnknownDate] = useState(false);
  const [cycleLength, setCycleLength] = useState(28);
  const [periodLength, setPeriodLength] = useState(5);

  async function finish() {
    await saveSettings({
      ...DEFAULT_SETTINGS,
      onboarded: true,
      cycleLength,
      periodLength,
      seedPeriodStart: unknownDate ? undefined : lastStart,
    });
    onDone();
  }

  return (
    <div className="onboarding">
      <div className="ob-dots">
        {[0, 1, 2, 3].map((i) => (
          <span key={i} className={i <= step ? 'on' : ''} />
        ))}
      </div>

      {step === 0 && (
        <section className="ob-step">
          <div className="logo-mark big"><span /></div>
          <h1 className="display">Ciao, sono Luna</h1>
          <p>Ti aiuto a capire il tuo ciclo, una fase alla volta.</p>
          <div className="privacy-card">
            <strong>🔒 I tuoi dati restano qui.</strong>
            <span>Niente account, niente server, niente pubblicità o tracciamento. Tutto è salvato solo su questo dispositivo.</span>
          </div>
          <button className="btn primary" onClick={() => setStep(1)}>Iniziamo</button>
        </section>
      )}

      {step === 1 && (
        <section className="ob-step">
          <h2 className="display">Quando è iniziato il tuo ultimo ciclo?</h2>
          <p className="muted">Il primo giorno di flusso vero, non lo spotting.</p>
          <input
            type="date"
            className="date-input"
            value={lastStart}
            max={today()}
            disabled={unknownDate}
            onChange={(e) => setLastStart(e.target.value)}
          />
          <label className="check">
            <input type="checkbox" checked={unknownDate} onChange={(e) => setUnknownDate(e.target.checked)} />
            Non me lo ricordo
          </label>
          <button className="btn primary" disabled={!unknownDate && !lastStart} onClick={() => setStep(2)}>
            Avanti
          </button>
        </section>
      )}

      {step === 2 && (
        <section className="ob-step">
          <h2 className="display">Quanto dura di solito il tuo ciclo?</h2>
          <p className="muted">Dal primo giorno di un ciclo al primo del successivo. In media sono 28 giorni, ma da 21 a 35 è normale.</p>
          <Stepper value={cycleLength} min={15} max={60} unit="giorni" onChange={setCycleLength} />
          <button className="btn primary" onClick={() => setStep(3)}>Avanti</button>
        </section>
      )}

      {step === 3 && (
        <section className="ob-step">
          <h2 className="display">E le mestruazioni quanto durano?</h2>
          <p className="muted">Di solito da 3 a 7 giorni.</p>
          <Stepper value={periodLength} min={1} max={12} unit="giorni" onChange={setPeriodLength} />
          <p className="muted small">Non sei sicura? Va bene così: Luna imparerà dai tuoi dati.</p>
          <button className="btn primary" onClick={finish}>Fatto ✨</button>
        </section>
      )}

      {step > 0 && (
        <button className="btn link" onClick={() => setStep(step - 1)}>← Indietro</button>
      )}
    </div>
  );
}
