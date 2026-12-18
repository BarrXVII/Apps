import { useState } from 'react';
import { HomeWidgets } from '../components/fun/Widgets';
import CycleRing from '../components/CycleRing';
import PhaseCard from '../components/PhaseCard';
import LogSummary from '../components/LogSummary';
import { IconPlus, IconSparkle } from '../components/Icons';
import { infoForDate, type CycleStats } from '../lib/cycle';
import { addDays, diffDays, formatShort, fromISO, today, weekdayLetter, type ISODate } from '../lib/dates';
import { PHASES, DISCLAIMER } from '../lib/phases';
import type { Appearance, DayLog } from '../lib/types';
import { upcoming, type Insight } from '../lib/insights';

const CONF_LABEL = { alta: 'Alta', media: 'Media', bassa: 'Bassa' } as const;
const CONF_DOTS = { alta: 3, media: 2, bassa: 1 } as const;

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? 'Buongiorno' : h < 18 ? 'Buon pomeriggio' : 'Buonasera';
}

export default function Home(props: {
  stats: CycleStats;
  logMap: Map<ISODate, DayLog>;
  insights: Insight[];
  onEdit: (d: ISODate) => void;
  onPregnancy: () => void;
  appearance: Appearance;
}) {
  const { stats, logMap, insights, onEdit, onPregnancy, appearance: ap } = props;
  const tiles = { ...ap.tiles, fertile: ap.tiles.fertile && ap.showFertile };
  const nTiles = Object.values(tiles).filter(Boolean).length;
  const t = today();
  const [selected, setSelected] = useState<ISODate>(t);
  const info = infoForDate(selected, stats);
  const todayInfo = infoForDate(t, stats);
  const log = logMap.get(selected);
  const week = Array.from({ length: 7 }, (_, i) => addDays(t, i - 3));
  const soon = todayInfo ? upcoming(insights, todayInfo.daysToNext, todayInfo.day, stats.periodLength) : [];

  // Finestra fertile del ciclo corrente (date).
  let fertileText = '—';
  if (todayInfo) {
    const ov = addDays(todayInfo.cycleStart, stats.ovulationDay - 1);
    const fs = addDays(ov, -5);
    const fe = addDays(ov, 1);
    if (t < fs) fertileText = `dal ${formatShort(fs)}`;
    else if (t <= fe) fertileText = 'In corso';
    else fertileText = 'Conclusa';
  }

  return (
    <div className="home">
      <header className="top">
        <div>
          <span className="eyebrow">{greeting()}{ap.name.trim() ? `, ${ap.name.trim()}` : ''}</span>
          <h1 className="display">
            {fromISO(selected).toLocaleDateString('it-IT', { day: 'numeric', month: 'long' })}
          </h1>
        </div>
        <div className="logo-mark" aria-hidden>
          <span />
        </div>
      </header>

      <div className="week">
        {week.map((d) => {
          const i = infoForDate(d, stats);
          const l = logMap.get(d);
          const isPeriod = l?.flow && l.flow !== 'spotting';
          const cls = [
            'week-day',
            d === selected && 'sel',
            d === t && 'today',
            isPeriod && 'period',
            !isPeriod && i?.phase === 'menstrual' && d > t && 'pred',
            i?.fertile && 'fertile',
          ]
            .filter(Boolean)
            .join(' ');
          return (
            <button key={d} className={cls} onClick={() => setSelected(d)}>
              <span className="wd">{weekdayLetter(d)}</span>
              <span className="wn">{fromISO(d).getDate()}</span>
              <span className="wdot">{l && (l.symptoms.length || l.moods.length || l.note) ? '•' : ''}</span>
            </button>
          );
        })}
      </div>

      <CycleRing
        cycleLength={info?.cycleLength ?? stats.avgLength}
        periodLength={stats.periodLength}
        ovulationDay={info?.ovulationDay ?? stats.ovulationDay}
        day={info?.day ?? null}
      >
        {!info && stats.awaitingFirst ? (
          <>
            <span className="rc-small">Dopo la gravidanza</span>
            <strong className="rc-mid">Segna il primo giorno del ciclo quando arriva</strong>
          </>
        ) : !info ? (
          <>
            <span className="rc-small">Nessun ciclo registrato</span>
            <strong className="rc-mid">Segna il primo giorno di flusso</strong>
          </>
        ) : info.late ? (
          <>
            <span className="rc-small">Ritardo</span>
            <strong className="rc-big display">{-info.daysToNext}</strong>
            <span className="rc-small">{-info.daysToNext === 1 ? 'giorno' : 'giorni'} · giorno {info.day}</span>
          </>
        ) : (
          <>
            <span className="rc-small">{info.predicted ? 'Giorno previsto' : 'Giorno del ciclo'}</span>
            <strong className="rc-big display">{info.day}</strong>
            <span className="rc-phase" style={{ background: PHASES[info.phase].color }}>
              {PHASES[info.phase].name}
            </span>
            {info.fertile && <span className="rc-small fertile">{info.ovulation ? '✦ ovulazione prevista' : '✿ fertile'}</span>}
          </>
        )}
      </CycleRing>

      {todayInfo && nTiles > 0 && (
        <div className={`bento ${nTiles % 2 ? 'odd' : ''}`}>
          {tiles.next && (
          <div className="tile tile-coral">
            <span className="tile-label">Prossimo ciclo</span>
            {todayInfo.late ? (
              <>
                <strong className="tile-num display">+{-todayInfo.daysToNext}</strong>
                <span className="tile-sub">giorni di ritardo</span>
              </>
            ) : (
              <>
                <strong className="tile-num display">
                  {todayInfo.daysToNext}
                  <small> gg</small>
                </strong>
                <span className="tile-sub">
                  ~{formatShort(todayInfo.nextStart)} · ±{stats.spread}
                </span>
              </>
            )}
            <span className="shape shape-circle" />
          </div>
          )}
          {tiles.fertile && (
          <div className="tile tile-lilac">
            <span className="tile-label">Finestra fertile</span>
            <strong className="tile-mid display">{fertileText}</strong>
            <span className="tile-sub">ovulazione ~{formatShort(addDays(todayInfo.cycleStart, stats.ovulationDay - 1))}</span>
            <span className="shape shape-star">✦</span>
          </div>
          )}
          {tiles.confidence && (
          <div className="tile tile-white">
            <span className="tile-label">Affidabilità</span>
            <span className="conf">
              {[1, 2, 3].map((n) => (
                <i key={n} className={n <= CONF_DOTS[stats.confidence] ? 'on' : ''} />
              ))}
            </span>
            <strong className="tile-mid display">{CONF_LABEL[stats.confidence]}</strong>
            <span className="tile-sub">
              {stats.irregular ? 'cicli irregolari: range ampio' : `${stats.usedLengths.length} cicli analizzati`}
            </span>
          </div>
          )}
          {tiles.average && (
          <div className="tile tile-mint">
            <span className="tile-label">Ciclo medio</span>
            <strong className="tile-num display">
              {stats.avgLength}
              <small> gg</small>
            </strong>
            <span className="tile-sub">mestruazioni ~{stats.periodLength} gg</span>
            <span className="shape shape-pill" />
          </div>
          )}
        </div>
      )}

      {soon.length > 0 && (
        <div className="card insight-card">
          <div className="insight-head">
            <IconSparkle />
            <strong>Nei prossimi giorni potresti notare</strong>
          </div>
          <div className="chips">
            {soon.map((s) => (
              <span key={s.item.id} className="chip on">
                {s.item.emoji} {s.item.label}
              </span>
            ))}
          </div>
          <p className="muted small">In base ai tuoi cicli passati.</p>
        </div>
      )}

      <button className="btn primary wide" onClick={() => onEdit(selected)}>
        <IconPlus /> {log ? 'Modifica' : 'Annota'} {selected === t ? 'oggi' : formatShort(selected)}
      </button>

      {log && <LogSummary log={log} />}

      {info && <PhaseCard phase={info.phase} />}

      {todayInfo && selected === t && diffDays(todayInfo.cycleStart, t) >= 0 && (
        <p className="muted small center">Ciclo iniziato il {formatShort(todayInfo.cycleStart)}</p>
      )}

      {todayInfo?.late ? (
        <button className="card preg-entry strong" onClick={onPregnancy}>
          <span className="preg-entry-emoji">🤰</span>
          <span>
            <strong>Ritardo di {-todayInfo.daysToNext} {-todayInfo.daysToNext === 1 ? 'giorno' : 'giorni'}: potresti essere incinta?</strong>
            <span className="block small muted">Un test di gravidanza è affidabile dal primo giorno di ritardo. Se è positivo, attiva la modalità gravidanza.</span>
          </span>
        </button>
      ) : (
        <button className="btn ghost preg-entry-btn" onClick={onPregnancy}>🤰 Sono incinta / possibile gravidanza</button>
      )}

      <HomeWidgets />

      <p className="disclaimer">{DISCLAIMER}</p>
    </div>
  );
}
