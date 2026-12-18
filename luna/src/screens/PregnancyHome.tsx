import { useState } from 'react';
import { HomeWidgets } from '../components/fun/Widgets';
import PregnancyRing from '../components/PregnancyRing';
import { IconChevron, IconPlus } from '../components/Icons';
import { formatShort, fromISO, today } from '../lib/dates';
import { MOODS } from '../lib/options';
import {
  CHECKLIST,
  PREG_ALERT_IDS,
  PREG_DISCLAIMER,
  PREG_SYMPTOMS,
  TRIMESTERS,
  pregnancyStatus,
  trimesterOf,
  weekInfo,
} from '../lib/pregnancy';
import type { Pregnancy } from '../lib/types';

const ALL_PREG = PREG_SYMPTOMS.flatMap((g) => g.items);

export default function PregnancyHome(props: {
  pregnancy: Pregnancy;
  onLog: () => void;
  onUndo: () => void;
  onDismissUndo: () => void;
  onOpenVisits: () => void;
  name?: string;
}) {
  const { pregnancy: p, onLog, onUndo, onDismissUndo, onOpenVisits } = props;
  const st = pregnancyStatus(p);
  const [week, setWeek] = useState(Math.max(4, st.currentWeek));
  const w = weekInfo(week);
  const t = today();
  const log = p.diary[t];
  const showUndo = !p.undoDismissed && Date.now() - p.startedAt < 24 * 3600_000;
  const nextVisit = CHECKLIST.find((c) => !p.checklist[c.id]?.done && c.weeks[1] >= st.currentWeek);
  const tri = TRIMESTERS[st.trimester];

  return (
    <div className="home">
      {showUndo && (
        <div className="undo-card">
          <span>
            <strong>Modalità gravidanza attivata</strong>
            <span className="block small">Hai sbagliato a toccare? Torni subito alla schermata del ciclo, senza perdere nulla.</span>
          </span>
          <div className="undo-actions">
            <button className="btn undo-btn" onClick={onUndo}>↩︎ Annulla</button>
            <button className="btn link small" onClick={onDismissUndo}>Va bene così</button>
          </div>
        </div>
      )}

      <header className="top">
        <div>
          <span className="eyebrow">{props.name?.trim() ? `Ciao ${props.name.trim()} · ` : 'Gravidanza · '}{tri.name.toLowerCase()}</span>
          <h1 className="display">Settimana {st.currentWeek}</h1>
        </div>
        <div className="logo-mark preg" aria-hidden>
          <span />
        </div>
      </header>

      <PregnancyRing gaDays={st.gaDays}>
        <span className="rc-small">Età gestazionale</span>
        <strong className="rc-big display">
          {st.weeks}
          <small>+{st.days}</small>
        </strong>
        <span className="rc-phase" style={{ background: `var(--tri-${st.trimester})` }}>
          {st.trimester}° trimestre
        </span>
        <span className="rc-small">{Math.round(st.progress * 100)}% del percorso</span>
      </PregnancyRing>

      <div className="bento">
        <div className="tile tile-coral">
          <span className="tile-label">Parto previsto</span>
          {st.daysToDue >= 0 ? (
            <strong className="tile-num display">
              {st.daysToDue}
              <small> gg</small>
            </strong>
          ) : (
            <strong className="tile-num display">
              +{-st.daysToDue}
              <small> gg</small>
            </strong>
          )}
          <span className="tile-sub">
            {st.daysToDue >= 0 ? '' : 'oltre il termine · '}
            {fromISO(p.dueDate).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' })}
          </span>
          <span className="shape shape-circle" />
        </div>
        <div className="tile tile-lilac">
          <span className="tile-label">Grande come</span>
          <span className="tile-emoji">{weekInfo(st.currentWeek).emoji}</span>
          <strong className="tile-mid display">{weekInfo(st.currentWeek).size}</strong>
          <span className="tile-sub">{weekInfo(st.currentWeek).measure}</span>
        </div>
        <button className="tile tile-white tile-btn" onClick={onOpenVisits}>
          <span className="tile-label">Prossimo controllo</span>
          {nextVisit ? (
            <>
              <strong className="tile-mid display small-mid">{nextVisit.title}</strong>
              <span className="tile-sub">
                {nextVisit.weeks[0] === nextVisit.weeks[1] ? `settimana ${nextVisit.weeks[0]}` : `settimane ${nextVisit.weeks[0]}–${nextVisit.weeks[1]}`}
              </span>
            </>
          ) : (
            <strong className="tile-mid display">Tutto fatto ✓</strong>
          )}
        </button>
        <div className="tile tile-mint">
          <span className="tile-label">Mancano</span>
          <strong className="tile-num display">
            {Math.max(0, 40 - st.weeks)}
            <small> sett.</small>
          </strong>
          <span className="tile-sub">{tri.range}</span>
          <span className="shape shape-pill" />
        </div>
      </div>

      <button className="btn primary wide" onClick={onLog}>
        <IconPlus /> {log ? 'Modifica il diario di oggi' : 'Scrivi nel diario di oggi'}
      </button>

      {log && (
        <div className="card">
          <h3>Oggi</h3>
          {log.symptoms.some((s) => PREG_ALERT_IDS.has(s)) && (
            <div className="alert-card">
              <strong>⚠️ Hai segnato un sintomo da controllare</strong>
              <span className="small">Contatta chi ti segue o il pronto soccorso ostetrico. In emergenza chiama il 112.</span>
            </div>
          )}
          <div className="chips">
            {[...log.moods.map((id) => MOODS.find((m) => m.id === id)), ...log.symptoms.map((id) => ALL_PREG.find((s) => s.id === id))]
              .filter(Boolean)
              .map((c) => (
                <span key={c!.id} className="chip on">
                  {c!.emoji} {c!.label}
                </span>
              ))}
          </div>
          {log.note && <p className="note-text">{log.note}</p>}
        </div>
      )}

      <div className="card week-card">
        <div className="week-nav">
          <button className="icon-btn" aria-label="Settimana precedente" disabled={week <= 4} onClick={() => setWeek(week - 1)}>
            <IconChevron dir="left" />
          </button>
          <div className="center">
            <span className="eyebrow">{week === st.currentWeek ? 'Questa settimana' : `${trimesterOf(week)}° trimestre`}</span>
            <strong className="display week-title">Settimana {week}</strong>
          </div>
          <button className="icon-btn" aria-label="Settimana successiva" disabled={week >= 41} onClick={() => setWeek(week + 1)}>
            <IconChevron />
          </button>
        </div>
        <div className="baby-size">
          <span className="baby-emoji">{w.emoji}</span>
          <div>
            <strong>Grande come {w.size}</strong>
            <span className="block muted small">{w.measure}</span>
          </div>
        </div>
        <h4>👶 Il bambino</h4>
        <p>{w.baby}</p>
        <h4>🤍 La mamma</h4>
        <p>{w.mom}</p>
        {week !== st.currentWeek && (
          <button className="btn link small-link" onClick={() => setWeek(st.currentWeek)}>Torna a questa settimana</button>
        )}
      </div>

      <div className="card tri-card" style={{ ['--tri' as string]: `var(--tri-${st.trimester})` }}>
        <span className="tri-badge display">{st.trimester}°</span>
        <div>
          <strong className="display">{tri.name}</strong>
          <span className="block muted small">{tri.range}</span>
          <p>{tri.text}</p>
        </div>
      </div>

      <HomeWidgets />

      <p className="muted small center">
        Calcolata {p.dueSource === 'lmp' ? `dall'ultimo ciclo (${formatShort(p.lmp)})` : p.dueSource === 'doctor' ? 'dalla data indicata dal medico' : "dall'ecografia"}. Puoi correggerla dal Profilo.
      </p>
      <p className="disclaimer">{PREG_DISCLAIMER}</p>
    </div>
  );
}
