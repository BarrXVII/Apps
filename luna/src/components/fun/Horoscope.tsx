import { useState } from 'react';
import { addDays, formatLong, today } from '../../lib/dates';
import { HOROSCOPE_DISCLAIMER, SIGNS, horoscope, signById, signFromDate, type SignId } from '../../lib/horoscope';
import { celebrate } from '../../lib/motion';
import { useFun } from './FunContext';
import Shell from './Shell';

const Stars = ({ v }: { v: number }) => (
  <span className="h-stars" aria-label={`${v} su 5`}>
    {'★'.repeat(v)}
    <i>{'★'.repeat(5 - v)}</i>
  </span>
);

function SignPicker({ onPick, current }: { onPick: (s: SignId) => void; current?: SignId }) {
  const [birth, setBirth] = useState('');
  return (
    <>
      <div className="sign-grid">
        {SIGNS.map((s) => (
          <button key={s.id} className={`sign-btn ${current === s.id ? 'on' : ''}`} onClick={() => onPick(s.id)}>
            <span className="sign-glyph">{s.emoji}</span>
            <span>{s.name}</span>
          </button>
        ))}
      </div>
      <div className="set-row">
        <span className="small">Non lo sai? Data di nascita</span>
        <input type="date" value={birth} onChange={(e) => setBirth(e.target.value)} aria-label="Data di nascita" />
        <button className="btn ghost" disabled={!birth} onClick={() => onPick(signFromDate(birth))}>Trova</button>
      </div>
    </>
  );
}

/** Riquadro compatto per home e Svago. */
export function HoroscopeWidget() {
  const { fun, phase, openTool } = useFun();
  if (!fun.sign) {
    return (
      <button className="card widget horo-widget tile-btn" onClick={() => openTool('horoscope')}>
        <span className="eyebrow">🔮 Oroscopo lunare</span>
        <strong className="block display">Scegli il tuo segno</strong>
        <span className="small muted">Ogni giorno un messaggio che unisce segno, luna e fase del ciclo.</span>
      </button>
    );
  }
  const h = horoscope(fun.sign, phase);
  return (
    <button className="card widget horo-widget tile-btn" onClick={() => openTool('horoscope')}>
      <div className="moon-row">
        <span className="moon-emoji" aria-hidden>{h.sign.emoji}</span>
        <div>
          <span className="eyebrow">🔮 Oroscopo · {h.moon.emoji} {h.moon.name}</span>
          <strong className="block display">{h.sign.name}</strong>
          <span className="small">{h.text[0]}</span>
        </div>
      </div>
      <span className="small muted">Colore {h.color.toLowerCase()} · numero {h.number} · tocca per leggere tutto →</span>
    </button>
  );
}

export default function Horoscope({ onClose }: { onClose: () => void }) {
  const { fun, update, phase } = useFun();
  const [changing, setChanging] = useState(!fun.sign);
  const [day, setDay] = useState(0);
  const pick = (s: SignId) => {
    update((f) => ({ ...f, sign: s }));
    setChanging(false);
    celebrate('stars', 18);
  };
  const date = addDays(today(), day);
  const h = fun.sign ? horoscope(fun.sign, day === 0 ? phase : null, date) : null;

  return (
    <Shell title="Oroscopo lunare" onClose={onClose}>
      {changing || !h ? (
        <div className="card">
          <h3>Qual è il tuo segno?</h3>
          <SignPicker onPick={pick} current={fun.sign} />
        </div>
      ) : (
        <>
          <div className="seg small">
            <button className={day === 0 ? 'on' : ''} onClick={() => setDay(0)}>Oggi</button>
            <button className={day === 1 ? 'on' : ''} onClick={() => setDay(1)}>Domani</button>
          </div>
          <div className="card horo-card" key={date}>
            <div className="horo-head">
              <span className="horo-glyph">{h.sign.emoji}</span>
              <div>
                <strong className="display block">{h.sign.name}</strong>
                <span className="small muted">{formatLong(date)} · elemento {h.sign.element}</span>
              </div>
              <span className="horo-moon" title={`${h.moon.name}, ${h.moon.illumination}%`}>{h.moon.emoji}</span>
            </div>
            {h.text.map((t, i) => (
              <p key={i} className={i === 0 ? 'horo-lead' : ''}>{t}</p>
            ))}
            {day > 0 && <p className="small muted">La fase del ciclo di domani la scopri domani 😉</p>}
            <div className="horo-areas">
              {h.stars.map((s) => (
                <div key={s.area}>
                  <span>{s.area}</span>
                  <Stars v={s.value} />
                </div>
              ))}
            </div>
            <div className="horo-lucky">
              <span>🎨 <strong>{h.color}</strong></span>
              <span>🔢 <strong>{h.number}</strong></span>
              <span>🫖 Coccola: <strong>{h.ritual}</strong></span>
            </div>
          </div>
          <button className="btn ghost wide" onClick={() => setChanging(true)}>Cambia segno</button>
        </>
      )}
      <p className="small muted center">{HOROSCOPE_DISCLAIMER}</p>
      {fun.sign && !changing && <p className="small muted center">Segno scelto: {signById(fun.sign).name}</p>}
    </Shell>
  );
}
