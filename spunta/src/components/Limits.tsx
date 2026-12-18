// Limiti di spesa: scheda con l'avanzamento e finestra per impostarli.
import { useState } from 'react';
import { fmtDay } from '../lib/dates';
import { fmtMoney, LIMIT_NAME, LIMIT_PERIODS, limitStatus, parseAmount, type LimitInfo } from '../lib/money';
import { setLimits, toast, useStore } from '../lib/store';
import { play } from '../lib/feel';
import { Sheet } from './Sheet';

const tone = (pct: number) => (pct >= 100 ? 'over' : pct >= 80 ? 'warn' : 'ok');

function LimitRow({ x }: { x: LimitInfo }) {
  const n = LIMIT_NAME[x.period];
  return (
    <div className={`limit ${tone(x.pct)}`}>
      <div className="row between">
        <b>{n.label}</b>
        <span className="num small">{fmtMoney(x.spent)} / {fmtMoney(x.limit)}</span>
      </div>
      <div className="progress"><i style={{ width: `${Math.min(100, x.pct)}%` }} /></div>
      <span className="tiny muted">
        {x.left < 0
          ? `Superato di ${fmtMoney(-x.left)} · fino a ${x.period === 'week' ? fmtDay(x.to) : LIMIT_NAME[x.period].end}`
          : `Restano ${fmtMoney(x.left)}${x.daysLeft > 1 ? ` · circa ${fmtMoney(x.perDay)} al giorno per ${x.daysLeft} giorni` : ' · ultimo giorno'}`}
      </span>
    </div>
  );
}

export function LimitsCard() {
  const s = useStore();
  const [open, setOpen] = useState(false);
  const list = limitStatus(s.money, s.core.settings.limits);
  return (
    <>
      {list.length ? (
        <div className="card col">
          <div className="row between">
            <h3>🎯 Limiti di spesa</h3>
            <button className="link" onClick={() => setOpen(true)}>Modifica</button>
          </div>
          {list.map((x) => <LimitRow key={x.period} x={x} />)}
          <span className="tiny muted">Chiudi un periodo dentro il limite e vinci una capsula: bronzo a settimana, argento al mese, oro all'anno.</span>
        </div>
      ) : (
        <button className="card row limit-cta" onClick={() => setOpen(true)}>
          <span style={{ fontSize: '1.6rem' }}>🎯</span>
          <span className="col" style={{ gap: 2, textAlign: 'left' }}>
            <b>Imposta un limite di spesa</b>
            <span className="small muted">Settimanale, mensile o annuale. Pippo ti aiuta a rispettarlo.</span>
          </span>
        </button>
      )}
      {open && <LimitsSheet onClose={() => setOpen(false)} />}
    </>
  );
}

export function LimitsSheet({ onClose }: { onClose: () => void }) {
  const s = useStore();
  const cur = s.core.settings.limits;
  const [vals, setVals] = useState(() => Object.fromEntries(LIMIT_PERIODS.map((p) => [p, cur[p] ? String(cur[p] / 100).replace('.', ',') : ''])) as Record<string, string>);
  const bad = LIMIT_PERIODS.filter((p) => vals[p].trim() && parseAmount(vals[p]) === null);
  const save = () => {
    if (bad.length) return;
    setLimits({ week: parseAmount(vals.week) ?? 0, month: parseAmount(vals.month) ?? 0, year: parseAmount(vals.year) ?? 0 });
    play('success');
    toast('Limiti salvati', '🎯');
    onClose();
  };
  return (
    <Sheet title="Limiti di spesa" onClose={onClose}>
      <div className="col">
        <p className="small muted">Lascia vuoto per non avere un limite. Contano solo le uscite.</p>
        {LIMIT_PERIODS.map((p) => (
          <label key={p} className="field">
            <span>Limite {LIMIT_NAME[p].adj}</span>
            <div className="input-euro">
              <input className="input num" inputMode="decimal" placeholder={p === 'week' ? 'Es. 150' : p === 'month' ? 'Es. 800' : 'Es. 9000'} value={vals[p]} aria-invalid={bad.includes(p)}
                onChange={(e) => setVals({ ...vals, [p]: e.target.value })} />
              <span>€</span>
            </div>
          </label>
        ))}
        {bad.length > 0 && <p className="small" style={{ color: 'var(--out)' }}>Controlla gli importi: usa solo numeri, per esempio 150 o 82,50.</p>}
        <button className="btn primary block" onClick={save} disabled={bad.length > 0}>Salva</button>
      </div>
    </Sheet>
  );
}
