import { useMemo, useState } from 'react';
import { IconChevron, IconPlus } from '../components/Icons';
import LogSummary from '../components/LogSummary';
import { infoForDate, type CycleStats } from '../lib/cycle';
import { formatLong, fromISO, toISO, today, type ISODate } from '../lib/dates';
import { PHASES } from '../lib/phases';
import type { DayLog } from '../lib/types';

const WEEKDAYS = ['L', 'M', 'M', 'G', 'V', 'S', 'D'];

export default function CalendarScreen(props: {
  stats: CycleStats;
  logMap: Map<ISODate, DayLog>;
  onEdit: (d: ISODate) => void;
}) {
  const { stats, logMap, onEdit } = props;
  const t = today();
  const [month, setMonth] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });
  const [selected, setSelected] = useState<ISODate>(t);

  const days = useMemo(() => {
    const first = new Date(month);
    const offset = (first.getDay() + 6) % 7; // lunedì = 0
    const count = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
    const cells: (ISODate | null)[] = Array(offset).fill(null);
    for (let i = 1; i <= count; i++) cells.push(toISO(new Date(month.getFullYear(), month.getMonth(), i)));
    return cells;
  }, [month]);

  const shift = (n: number) => setMonth(new Date(month.getFullYear(), month.getMonth() + n, 1));
  const info = infoForDate(selected, stats);
  const log = logMap.get(selected);

  return (
    <div className="calendar">
      <header className="top">
        <div>
          <span className="eyebrow">Calendario</span>
          <h1 className="display cap">{month.toLocaleDateString('it-IT', { month: 'long', year: 'numeric' })}</h1>
        </div>
        <div className="month-nav">
          <button className="icon-btn" onClick={() => shift(-1)} aria-label="Mese precedente">
            <IconChevron dir="left" />
          </button>
          <button className="icon-btn" onClick={() => shift(1)} aria-label="Mese successivo">
            <IconChevron dir="right" />
          </button>
        </div>
      </header>

      <div className="card cal-card">
        <div className="cal-grid cal-head">
          {WEEKDAYS.map((w, i) => (
            <span key={i}>{w}</span>
          ))}
        </div>
        <div className="cal-grid">
          {days.map((d, i) => {
            if (!d) return <span key={`e${i}`} />;
            const l = logMap.get(d);
            const di = infoForDate(d, stats);
            const period = l?.flow && l.flow !== 'spotting';
            const predictedPeriod = !period && d > t && di?.phase === 'menstrual';
            const cls = [
              'cal-day',
              period && 'period',
              predictedPeriod && 'pred',
              !period && !predictedPeriod && di?.fertile && 'fertile',
              di?.ovulation && 'ovu',
              d === t && 'today',
              d === selected && 'sel',
              d > t && 'future',
            ]
              .filter(Boolean)
              .join(' ');
            return (
              <button key={d} className={cls} onClick={() => setSelected(d)}>
                {fromISO(d).getDate()}
                {l && (l.symptoms.length > 0 || l.moods.length > 0 || l.note) && <i className="dot" />}
              </button>
            );
          })}
        </div>
        <div className="legend">
          <span><i className="lg period" /> Mestruazioni</span>
          <span><i className="lg pred" /> Previste</span>
          <span className="lg-fertile"><i className="lg fertile" /> Fertile</span>
          <span className="lg-fertile"><i className="lg ovu" /> Ovulazione</span>
        </div>
      </div>

      {month.getMonth() !== new Date().getMonth() && (
        <button className="btn ghost" onClick={() => { const d = new Date(); setMonth(new Date(d.getFullYear(), d.getMonth(), 1)); setSelected(t); }}>
          Torna a oggi
        </button>
      )}

      <div className="card day-detail">
        <span className="eyebrow cap">{formatLong(selected)}</span>
        {info ? (
          <div className="dd-row">
            <span className="dd-day display">{info.late ? `+${-info.daysToNext}` : info.day}</span>
            <div>
              <strong>{info.late ? 'Giorni di ritardo' : `Giorno del ciclo${info.predicted ? ' (previsto)' : ''}`}</strong>
              <span className="phase-pill" style={{ background: PHASES[info.phase].color }}>
                {PHASES[info.phase].name}
              </span>
              {info.fertile && <span className="phase-pill lilac fert-pill">{info.ovulation ? '✦ Ovulazione' : '✿ Fertile'}</span>}
            </div>
          </div>
        ) : (
          <p className="muted">Nessun ciclo registrato prima di questa data.</p>
        )}
        {log && <LogSummary log={log} />}
        <button className="btn primary" onClick={() => onEdit(selected)}>
          <IconPlus /> {log ? 'Modifica' : 'Annota'}
        </button>
      </div>
    </div>
  );
}
