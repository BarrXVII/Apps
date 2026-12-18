// Contapassi: camminata in tempo reale con la posizione, oppure passi segnati a mano con il contachilometri.
import { useEffect, useRef, useState } from 'react';
import { goalValue, setGoal, updateSettings, useStore } from '../lib/store';
import { elapsedOf, geoAvailable, pauseWalk, resumeWalk, startWalk, stopWalk, useWalk, type WalkState } from '../lib/walk';
import { Ring } from '../components/Ring';
import { Seg } from '../components/Sheet';
import { confetti, play } from '../lib/feel';
import { addDays, today, fmtDay } from '../lib/dates';

const DIGITS = 5;

function Wheel({ d, onChange, label }: { d: number; onChange: (v: number) => void; label: string }) {
  const start = useRef<number | null>(null);
  return (
    <div className="wheel" role="spinbutton" aria-label={label} aria-valuenow={d} tabIndex={0}
      onKeyDown={(e) => { if (e.key === 'ArrowUp') onChange((d + 1) % 10); if (e.key === 'ArrowDown') onChange((d + 9) % 10); }}
      onPointerDown={(e) => { start.current = e.clientY; (e.target as HTMLElement).setPointerCapture?.(e.pointerId); }}
      onPointerMove={(e) => {
        if (start.current === null) return;
        const dy = e.clientY - start.current;
        if (Math.abs(dy) > 22) { onChange((d + (dy < 0 ? 1 : 9)) % 10); start.current = e.clientY; play('tick'); }
      }}
      onPointerUp={() => (start.current = null)}>
      <button aria-label="Su" onClick={() => { onChange((d + 1) % 10); play('tick'); }}>▲</button>
      <div className="wheel-win">
        <span className="ghost">{(d + 1) % 10}</span>
        <span className="cur">{d}</span>
        <span className="ghost">{(d + 9) % 10}</span>
      </div>
      <button aria-label="Giù" onClick={() => { onChange((d + 9) % 10); play('tick'); }}>▼</button>
    </div>
  );
}

function Manual() {
  const s = useStore();
  const g = s.core.goals.find((x) => x.id === 'steps')!;
  const saved = goalValue(s, 'steps');
  const [value, setValue] = useState(saved);
  const [msg, setMsg] = useState<string | null>(null);
  const digits = String(Math.min(99999, value)).padStart(DIGITS, '0').split('').map(Number);
  const setDigit = (i: number, d: number) => {
    const arr = [...digits];
    arr[i] = d;
    setValue(Number(arr.join('')));
    setMsg(null);
  };
  const pct = Math.min(1, value / g.target);
  const week = Array.from({ length: 7 }, (_, i) => addDays(today(), i - 6));
  const max = Math.max(g.target, ...week.map((d) => s.days[d]?.goals?.steps ?? 0));

  return (
    <div className="stage">
      <p className="muted" style={{ textAlign: 'center' }}>Gira le rotelle (trascina o usa le frecce) fino ai passi che segna il telefono oggi.</p>
      <div className="track">
        <div className="track-fill" style={{ width: `${pct * 100}%` }} />
        <span className="runner" style={{ left: `calc(${pct * 100}% - ${pct * 34}px)` }}>{pct >= 1 ? '🏆' : '🏃'}</span>
        <span className="flag">🏁</span>
      </div>
      <div className="odometer">
        {digits.map((d, i) => <Wheel key={i} d={d} label={`Cifra ${i + 1}`} onChange={(v) => setDigit(i, v)} />)}
      </div>
      <div className="chips" style={{ justifyContent: 'center' }}>
        {[500, 1000, 2000].map((n) => <button key={n} className="chip" onClick={() => { setValue(Math.min(99999, value + n)); setMsg(null); play('tick'); }}>+{n.toLocaleString('it-IT')}</button>)}
      </div>
      <p className="small muted">Obiettivo: <b>{g.target.toLocaleString('it-IT')}</b> passi · circa {(value * 0.00075).toLocaleString('it-IT', { maximumFractionDigits: 1 })} km</p>
      <button className="btn primary block" disabled={value === saved} onClick={() => {
        setGoal('steps', value);
        play('success');
        if (value >= g.target && saved < g.target) confetti({ count: 140, colors: ['#ff922b', '#ffd43b', '#fff', '#69db7c'] });
        setMsg('Salvato ✓');
      }}>{msg ?? `Segna ${value.toLocaleString('it-IT')} passi`}</button>
      <div className="card col" style={{ width: '100%' }}>
        <h3>Ultimi 7 giorni</h3>
        <div className="chart" style={{ height: 110 }}>
          {week.map((d) => {
            const v = s.days[d]?.goals?.steps ?? 0;
            return (
              <div className="b" key={d}>
                <div className="bars"><i style={{ height: `${(v / max) * 100}%`, background: v >= g.target ? 'linear-gradient(180deg,#ffd43b,#ff922b)' : '#ffc078', width: '60%' }} /></div>
                <span className="lab">{fmtDay(d, false).slice(0, 6)}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/* ---------- camminata in tempo reale ---------- */
export const fmtClock = (ms: number) => {
  const t = Math.floor(ms / 1000);
  const h = Math.floor(t / 3600);
  const m = Math.floor((t % 3600) / 60);
  const sec = t % 60;
  return (h ? `${h}:${String(m).padStart(2, '0')}` : String(m)) + `:${String(sec).padStart(2, '0')}`;
};
const fmtKm = (m: number) => (m / 1000).toLocaleString('it-IT', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const ERRORS: Record<string, string> = {
  denied: 'Spunta non ha il permesso di usare la posizione. Su iPhone: Impostazioni → Privacy e sicurezza → Localizzazione → Siti web di Safari (o Spunta) → "Mentre usi l\'app" e "Posizione esatta". Poi riprova.',
  nogeo: 'Questo browser non permette di usare la posizione. Puoi segnare i passi a mano.',
  slow: 'Sto cercando il segnale GPS… all\'aperto arriva prima.',
  unavailable: 'Il GPS non risponde: prova all\'aperto, lontano da palazzi alti.',
};

/** Disegno del percorso, adattato al riquadro. */
function Route({ path }: { path: [number, number][] }) {
  if (path.length < 2) return null;
  const lat0 = path[0][0];
  const k = Math.cos((lat0 * Math.PI) / 180);
  const pts = path.map(([la, lo]) => [lo * k, -la]);
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
  const span = Math.max(maxX - minX, maxY - minY, 1e-5);
  const W = 300, H = 150, pad = 14;
  const sc = Math.min((W - pad * 2) / span, (H - pad * 2) / span);
  const ox = (W - (maxX - minX) * sc) / 2, oy = (H - (maxY - minY) * sc) / 2;
  const xy = pts.map(([x, y]) => [ox + (x - minX) * sc, oy + (y - minY) * sc]);
  const d = xy.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join(' ');
  const [ex, ey] = xy[xy.length - 1];
  return (
    <svg className="route" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Percorso della camminata">
      <path d={d} className="route-line" />
      <circle cx={xy[0][0]} cy={xy[0][1]} r="5" className="route-start" />
      <circle cx={ex} cy={ey} r="11" className="route-pulse" />
      <circle cx={ex} cy={ey} r="6" className="route-now" />
    </svg>
  );
}

function useTick(on: boolean) {
  const [, setT] = useState(0);
  useEffect(() => {
    if (!on) return;
    const i = setInterval(() => setT((x) => x + 1), 1000);
    return () => clearInterval(i);
  }, [on]);
}

function Tracker() {
  const s = useStore();
  const w: WalkState = useWalk();
  const g = s.core.goals.find((x) => x.id === 'steps')!;
  useTick(w.status === 'on');
  const todaySteps = goalValue(s, 'steps') + (w.steps - w.committed);
  const pct = todaySteps / g.target;
  const reached = useRef(pct >= 1);
  useEffect(() => {
    if (pct >= 1 && !reached.current) {
      reached.current = true;
      play('legendary');
      confetti({ count: 180, colors: ['#ff922b', '#ffd43b', '#fff', '#69db7c'] });
    }
  }, [pct]);
  const ms = elapsedOf(w);
  const kmh = w.speed && !w.vehicle ? w.speed * 3.6 : 0;
  const walks = s.days[today()]?.walks ?? [];
  const [stride, setStride] = useState(false);
  const active = w.status !== 'idle';
  const err = w.error ?? (!geoAvailable() ? 'nogeo' : undefined);

  return (
    <div className="stage tracker" style={{ justifyContent: 'flex-start' }}>
      <Ring value={pct} size={190} stroke={16} colors={['#ffd43b', '#ff922b']}>
        <div className="col" style={{ gap: 0, alignItems: 'center' }}>
          <span style={{ fontSize: '1.6rem' }}>{pct >= 1 ? '🏆' : w.status === 'on' ? '🚶' : '👟'}</span>
          <b className="num" style={{ fontFamily: 'var(--display)', fontSize: '1.7rem' }}>{todaySteps.toLocaleString('it-IT')}</b>
          <span className="tiny muted">di {g.target.toLocaleString('it-IT')} passi</span>
        </div>
      </Ring>
      <p className="small" style={{ margin: 0, textAlign: 'center', fontWeight: 700 }}>
        {pct >= 1 ? 'Obiettivo di oggi raggiunto! 🎉' : `Mancano ${(g.target - todaySteps).toLocaleString('it-IT')} passi · circa ${fmtKm((g.target - todaySteps) * (s.core.settings.strideCm / 100))} km`}
      </p>

      {active && (
        <div className="walk-stats">
          <div><small>Tempo</small><b className="num">{fmtClock(ms)}<em>min</em></b></div>
          <div><small>Distanza</small><b className="num">{fmtKm(w.meters)}<em>km</em></b></div>
          <div><small>Velocità</small><b className="num">{kmh ? kmh.toLocaleString('it-IT', { maximumFractionDigits: 1 }) : '–'}<em>km/h</em></b></div>
          <div><small>Camminata</small><b className="num">{w.steps.toLocaleString('it-IT')}<em>passi</em></b></div>
        </div>
      )}
      {active && <Route path={w.path} />}
      {active && (
        <span className={`gps-chip ${w.status === 'on' && w.accuracy && w.accuracy <= 25 ? 'good' : ''}`}>
          {w.status === 'paused' ? '⏸ In pausa' : w.status === 'starting' || !w.accuracy ? '📡 Cerco il segnale GPS…' : w.vehicle ? '🚗 Troppo veloce: questo tratto non conta' : `📡 GPS attivo · precisione ${Math.round(w.accuracy)} m`}
        </span>
      )}
      {err && <p className="walk-error small">{ERRORS[err] ?? err}</p>}

      {w.status === 'idle' ? (
        <button className="btn primary block big-go" disabled={err === 'nogeo'} onClick={() => { play('success'); startWalk(); }}>▶ Inizia la camminata</button>
      ) : (
        <div className="row" style={{ width: '100%' }}>
          {w.status === 'paused'
            ? <button className="btn primary grow" onClick={() => { play('pop'); resumeWalk(); }}>▶ Riprendi</button>
            : <button className="btn grow" onClick={() => { play('pop'); pauseWalk(); }}>⏸ Pausa</button>}
          <button className="btn danger grow" onClick={() => { const r = stopWalk(); if (r && r.steps) { play('success'); confetti({ count: 80 }); } }}>⏹ Fine</button>
        </div>
      )}

      <p className="tiny muted" style={{ textAlign: 'center', margin: 0 }}>
        I passi sono stimati dalla strada che fai, con un passo da{' '}
        <button className="link tiny" onClick={() => setStride((x) => !x)}>{s.core.settings.strideCm} cm ✎</button>.
        Tieni Spunta aperta: lo schermo resta acceso da solo, ma se blocchi il telefono la posizione si ferma. In auto o in treno non conta.
      </p>
      {stride && (
        <div className="card col" style={{ width: '100%' }}>
          <b className="small">Lunghezza del passo: {s.core.settings.strideCm} cm</b>
          <input type="range" min={45} max={110} step={1} value={s.core.settings.strideCm} onChange={(e) => updateSettings({ strideCm: Number(e.target.value) })} aria-label="Lunghezza del passo in centimetri" />
          <span className="tiny muted">Di solito è circa il 41-45% della tua altezza: 1,60 m → 68 cm, 1,75 m → 75 cm, 1,90 m → 81 cm.</span>
        </div>
      )}

      {walks.length > 0 && (
        <div className="card col" style={{ width: '100%', gap: 8 }}>
          <h3>Camminate di oggi</h3>
          {[...walks].reverse().map((x) => (
            <div key={x.start} className="row between small">
              <span>🚶 {new Date(x.start).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' })} · {x.min} min · {fmtKm(x.m)} km</span>
              <b className="num">{x.steps.toLocaleString('it-IT')} passi</b>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function Steps() {
  const w = useWalk();
  const [tab, setTab] = useState<'walk' | 'manual'>('walk');
  return (
    <div className="col" style={{ gap: 14 }}>
      <Seg value={w.status !== 'idle' ? 'walk' : tab} onChange={setTab} options={[['walk', '📍 Camminata'], ['manual', '✍️ A mano']]} />
      {tab === 'walk' || w.status !== 'idle' ? <Tracker /> : <Manual />}
    </div>
  );
}
