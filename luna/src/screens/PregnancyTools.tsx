import { useEffect, useState } from 'react';
import { confirmDialog } from '../components/Confirm';
import { formatShort, today } from '../lib/dates';
import { PREG_DISCLAIMER, WHEN_TO_CALL, pregnancyStatus, summarizeContractions } from '../lib/pregnancy';
import type { Pregnancy } from '../lib/types';

type Tool = 'kicks' | 'contractions' | 'weight';

function useNow(active: boolean) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (!active) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [active]);
  return now;
}

const mmss = (ms: number) => {
  const s = Math.max(0, Math.round(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};
const hhmm = (t: number) => new Date(t).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' });

export default function PregnancyTools({ pregnancy: p, onChange }: { pregnancy: Pregnancy; onChange: (p: Pregnancy) => void }) {
  const [tool, setTool] = useState<Tool>(() => (p.contractions.some((c) => !c.end) ? 'contractions' : 'kicks'));
  return (
    <div className="tools">
      <header className="top">
        <div>
          <span className="eyebrow">Strumenti</span>
          <h1 className="display">Controlla</h1>
        </div>
      </header>
      <div className="seg">
        {([
          ['kicks', '👣 Movimenti'],
          ['contractions', '⏱️ Contrazioni'],
          ['weight', '⚖️ Peso'],
        ] as const).map(([id, label]) => (
          <button key={id} className={tool === id ? 'on' : ''} onClick={() => setTool(id)}>
            {label}
          </button>
        ))}
      </div>
      {tool === 'kicks' && <Kicks p={p} onChange={onChange} />}
      {tool === 'contractions' && <Contractions p={p} onChange={onChange} />}
      {tool === 'weight' && <Weight p={p} onChange={onChange} />}

      <div className="card call-card">
        <h3>📞 Quando chiamare subito</h3>
        <p className="small muted">Chiama chi ti segue o vai al pronto soccorso ostetrico se noti:</p>
        <ul className="small">{WHEN_TO_CALL.map((w) => <li key={w}>{w}</li>)}</ul>
        <p className="small"><strong>In emergenza chiama il 112.</strong></p>
      </div>
      <p className="disclaimer">{PREG_DISCLAIMER}</p>
    </div>
  );
}

function Kicks({ p, onChange }: { p: Pregnancy; onChange: (p: Pregnancy) => void }) {
  const active = p.kicks.find((k) => !k.end);
  const now = useNow(!!active);
  const week = pregnancyStatus(p).currentWeek;
  const past = p.kicks.filter((k) => k.end).slice(-7).reverse();

  const start = () => onChange({ ...p, kicks: [...p.kicks, { start: Date.now(), count: 0 }] });
  const tap = () =>
    onChange({ ...p, kicks: p.kicks.map((k) => (k === active ? { ...k, count: k.count + 1, end: k.count + 1 >= 10 ? Date.now() : undefined } : k)) });
  const stop = () =>
    onChange({ ...p, kicks: active!.count > 0 ? p.kicks.map((k) => (k === active ? { ...k, end: Date.now() } : k)) : p.kicks.filter((k) => k !== active) });
  const last = past[0];

  return (
    <div className="card tool-card">
      <h3>Conta i movimenti</h3>
      <p className="small muted">
        {week < 28 ? 'Si consiglia di solito dalla 28ª settimana. ' : ''}Scegli un momento in cui di solito è attivo, sdraiati sul fianco e tocca il pulsante a ogni movimento (calcio, giro, colpetto). Si ferma da solo a 10.
      </p>
      {active ? (
        <>
          <button className="big-tap" onClick={tap}>
            <strong className="display">{active.count}</strong>
            <span>tocca a ogni movimento</span>
          </button>
          <p className="center muted">⏱ {mmss(now - active.start)}</p>
          <button className="btn" onClick={stop}>Termina</button>
        </>
      ) : (
        <>
          {last && last.count >= 10 && last.end && Date.now() - last.end < 60_000 && (
            <p className="center ok-text">✓ 10 movimenti in {mmss(last.end - last.start)}</p>
          )}
          <button className="btn primary" onClick={start}>Inizia a contare</button>
        </>
      )}
      <div className="notice small">
        Non esiste un numero giusto per tutti: conta il <strong>suo</strong> ritmo abituale. Se si muove meno del solito o i movimenti cambiano, <strong>non aspettare il giorno dopo</strong>: chiama subito l'ospedale.
      </div>
      {past.length > 0 && (
        <table className="mini-table">
          <thead><tr><th>Giorno</th><th>Movimenti</th><th>Tempo</th></tr></thead>
          <tbody>
            {past.map((k) => (
              <tr key={k.start}>
                <td>{new Date(k.start).toLocaleDateString('it-IT', { day: 'numeric', month: 'short' })} {hhmm(k.start)}</td>
                <td>{k.count}</td>
                <td>{mmss(k.end! - k.start)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

function Contractions({ p, onChange }: { p: Pregnancy; onChange: (p: Pregnancy) => void }) {
  const active = p.contractions.find((c) => !c.end);
  const now = useNow(true);
  const week = pregnancyStatus(p).currentWeek;
  const sum = summarizeContractions(p.contractions, now);
  const list = p.contractions.filter((c) => c.end).slice(-12).reverse();
  const preterm = week < 37 && sum.count >= 4;

  const toggle = () =>
    onChange({
      ...p,
      contractions: active ? p.contractions.map((c) => (c === active ? { ...c, end: Date.now() } : c)) : [...p.contractions.slice(-200), { start: Date.now() }],
    });
  const clear = async () => {
    if (await confirmDialog("Cancellare l'elenco delle contrazioni?", 'Cancella', true)) onChange({ ...p, contractions: [] });
  };
  const lastStart = p.contractions.filter((c) => c.end).slice(-1)[0]?.start;

  return (
    <div className="card tool-card">
      <h3>Timer delle contrazioni</h3>
      <p className="small muted">Tocca quando inizia una contrazione e di nuovo quando finisce. Luna calcola durata e frequenza.</p>
      <button className={`big-tap ${active ? 'running' : ''}`} onClick={toggle}>
        <strong className="display">{active ? mmss(now - active.start) : 'Inizia'}</strong>
        <span>{active ? 'tocca quando finisce' : lastStart ? `ultima ${mmss(now - lastStart)} fa` : 'tocca quando inizia'}</span>
      </button>

      {(sum.rule511 || preterm) && (
        <div className="alert-card">
          {preterm ? (
            <>
              <strong>⚠️ Contrazioni regolari prima della 37ª settimana</strong>
              <span className="small">Chiama subito l'ospedale o il pronto soccorso ostetrico.</span>
            </>
          ) : (
            <>
              <strong>🏥 È il momento di chiamare l'ospedale</strong>
              <span className="small">Contrazioni ogni 5 minuti circa, di circa 1 minuto, da almeno un'ora (regola 5-1-1). Se non è il primo figlio o abiti lontano, chiama anche prima.</span>
            </>
          )}
        </div>
      )}

      <div className="bento tight">
        <div className="tile tile-lilac">
          <span className="tile-label">Ultima ora</span>
          <strong className="tile-num display">{sum.count}</strong>
          <span className="tile-sub">contrazioni</span>
        </div>
        <div className="tile tile-coral">
          <span className="tile-label">Ogni</span>
          <strong className="tile-num display">{sum.avgInterval ? sum.avgInterval.toFixed(1).replace('.', ',') : '—'}<small> min</small></strong>
          <span className="tile-sub">{sum.avgDuration ? `durata media ${Math.round(sum.avgDuration)} s` : 'durata media —'}</span>
        </div>
      </div>

      {list.length > 0 && (
        <>
          <table className="mini-table">
            <thead><tr><th>Inizio</th><th>Durata</th><th>Intervallo</th></tr></thead>
            <tbody>
              {list.map((c) => {
                const all = p.contractions.filter((x) => x.end);
                const i = all.indexOf(c);
                const prev = i > 0 ? all[i - 1] : null;
                return (
                  <tr key={c.start}>
                    <td>{hhmm(c.start)}</td>
                    <td>{mmss(c.end! - c.start)}</td>
                    <td>{prev ? mmss(c.start - prev.start) : '—'}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <button className="btn link small-link" onClick={clear}>Cancella elenco</button>
        </>
      )}
      <div className="notice small">
        Le contrazioni di prova (Braxton Hicks) sono irregolari e non aumentano. Quelle del travaglio diventano sempre più lunghe, forti e vicine. Vai subito se si rompono le acque, se perdi sangue o se il bambino si muove meno.
      </div>
    </div>
  );
}

function Weight({ p, onChange }: { p: Pregnancy; onChange: (p: Pregnancy) => void }) {
  const [date, setDate] = useState(today());
  const [kg, setKg] = useState('');
  const list = [...p.weights].sort((a, b) => a.date.localeCompare(b.date));
  const first = list[0];
  const last = list[list.length - 1];
  const gain = first && last ? last.kg - first.kg : null;

  const add = () => {
    const v = parseFloat(kg.replace(',', '.'));
    if (!(v > 25 && v < 250)) return;
    onChange({ ...p, weights: [...p.weights.filter((w) => w.date !== date), { date, kg: Math.round(v * 10) / 10 }] });
    setKg('');
  };
  const remove = (d: string) => onChange({ ...p, weights: p.weights.filter((w) => w.date !== d) });

  // Grafico semplice.
  const W = 320, H = 150, PAD = 26;
  const xs = list.map((w) => new Date(w.date).getTime());
  const ys = list.map((w) => w.kg);
  const minX = Math.min(...xs), maxX = Math.max(...xs);
  const minY = Math.floor(Math.min(...ys) - 1), maxY = Math.ceil(Math.max(...ys) + 1);
  const px = (x: number) => PAD + ((x - minX) / Math.max(1, maxX - minX)) * (W - PAD * 2);
  const py = (y: number) => H - PAD - ((y - minY) / Math.max(1, maxY - minY)) * (H - PAD * 2);
  const fmt = (n: number) => n.toFixed(1).replace('.', ',');

  return (
    <div className="card tool-card">
      <h3>Peso</h3>
      <div className="weight-form">
        <input type="date" className="date-input" value={date} max={today()} onChange={(e) => setDate(e.target.value)} />
        <input type="text" inputMode="decimal" className="date-input kg-input" placeholder="kg" value={kg} onChange={(e) => setKg(e.target.value)} />
        <button className="btn primary" onClick={add} disabled={!kg}>Aggiungi</button>
      </div>
      {list.length >= 2 && (
        <svg viewBox={`0 0 ${W} ${H}`} className="weight-chart" role="img" aria-label="Andamento del peso">
          {[minY, (minY + maxY) / 2, maxY].map((y) => (
            <g key={y}>
              <line x1={PAD} x2={W - PAD} y1={py(y)} y2={py(y)} className="grid" />
              <text x={2} y={py(y) + 4} className="axis">{Math.round(y)}</text>
            </g>
          ))}
          <polyline points={list.map((w, i) => `${px(xs[i])},${py(w.kg)}`).join(' ')} className="line" />
          {list.map((w, i) => (
            <circle key={w.date} cx={px(xs[i])} cy={py(w.kg)} r={4} className="pt">
              <title>{`${formatShort(w.date)}: ${fmt(w.kg)} kg`}</title>
            </circle>
          ))}
        </svg>
      )}
      {gain !== null && list.length >= 2 && (
        <p className="center">
          <strong className="display gain">{gain >= 0 ? '+' : ''}{fmt(gain)} kg</strong>
          <span className="block muted small">dal {formatShort(first.date)}</span>
        </p>
      )}
      {list.length > 0 && (
        <table className="mini-table">
          <tbody>
            {[...list].reverse().slice(0, 10).map((w) => (
              <tr key={w.date}>
                <td>{formatShort(w.date)}</td>
                <td>{fmt(w.kg)} kg</td>
                <td><button className="btn link small-link" onClick={() => remove(w.date)} aria-label="Elimina">✕</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <div className="notice small">
        L'aumento consigliato dipende dal peso di partenza: in media 11–16 kg con un peso nella norma, meno se si parte in sovrappeso. Chiedi a chi ti segue qual è il tuo obiettivo.
      </div>
    </div>
  );
}
