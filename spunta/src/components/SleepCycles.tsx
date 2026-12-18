// Sveglia consigliata: orari che cadono alla fine di un ciclo di sonno.
import { useState } from 'react';
import { bedtimeICS, bedtimesFor, nowHHMM, wakeTimesFrom, type SleepOption } from '../lib/sleep';
import { saveFile } from '../lib/download';
import { Seg } from './Sheet';

const KEY = 'spunta-wake';

export function SleepCycles() {
  const [mode, setMode] = useState<'wake' | 'now'>('wake');
  const [wake, setWake] = useState(() => localStorage.getItem(KEY) || '07:00');
  const [pick, setPick] = useState<SleepOption | null>(null);
  const opts = mode === 'wake' ? bedtimesFor(wake) : wakeTimesFrom(nowHHMM());
  return (
    <div className="card col sleep-cycles" style={{ width: '100%' }}>
      <h3>🔄 Ciclo del sonno</h3>
      <p className="tiny muted" style={{ margin: 0 }}>Il sonno va a cicli di circa 90 minuti: svegliarsi alla fine di un ciclo fa sentire più riposati. Conto anche 15 minuti per addormentarti.</p>
      <Seg value={mode} onChange={(v) => { setMode(v); setPick(null); }} options={[['wake', '⏰ Devo svegliarmi alle'], ['now', '🛏️ Vado a letto ora']]} />
      {mode === 'wake' && (
        <input className="input" type="time" value={wake} aria-label="Ora della sveglia" onChange={(e) => { setWake(e.target.value); localStorage.setItem(KEY, e.target.value); setPick(null); }} />
      )}
      <p className="small" style={{ margin: 0 }}><b>{mode === 'wake' ? 'Vai a letto alle:' : 'Metti la sveglia alle:'}</b></p>
      <div className="cycle-opts">
        {opts.map((o) => (
          <button key={o.cycles} className={`cycle ${o.best ? 'best' : ''} ${pick?.cycles === o.cycles ? 'on' : ''}`} onClick={() => setPick(o)}>
            <b className="num">{o.time}</b>
            <span>{o.cycles} cicli · {String(o.hours).replace('.', ',')} ore</span>
            {o.cycles === 6 ? <em>il top</em> : o.cycles === 5 ? <em>consigliato</em> : <em>se proprio devi</em>}
          </button>
        ))}
      </div>
      {mode === 'wake' && pick && (
        <button className="btn primary block" onClick={() => saveFile('spunta-a-letto.ics', bedtimeICS(pick.time, wake), 'text/calendar')}>
          🔔 Ricordamelo ogni sera (30 minuti prima delle {pick.time})
        </button>
      )}
      {mode === 'now' && <p className="tiny muted" style={{ margin: 0 }}>Imposta la sveglia nell’app Orologio dell’iPhone a uno di questi orari.</p>}
    </div>
  );
}
