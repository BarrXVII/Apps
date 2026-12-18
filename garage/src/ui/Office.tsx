import { useState } from 'react';
import { ACTIONS, ACTIONS_PER_MONTH, HIRE_COST, MAX_HIRES_PER_MONTH, ROLES, SALARY, SECTORS, STAT_LABELS, GOAL, HQ } from '../game/data';
import { hqIndex, monthlyCosts, mrr, runway, teamSize, valuation } from '../game/core';
import { actionCost, canHire, fundraiseStatus } from '../game/engine';
import type { ActionId, GameState, Role, Stat } from '../game/types';
import { count, money, monthLabel, pct } from './format';
import { Spark } from './Spark';

const STAT_ORDER: Stat[] = ['quality', 'safety', 'reputation', 'morale', 'hype', 'green'];
const STAT_HELP: Record<Stat, string> = {
  quality: 'Quanto è bravo il modello. Porta utenti e li tiene.',
  safety: 'Meno incidenti e guai con le autorità.',
  reputation: 'Cosa pensa di te il mondo. A zero è la fine.',
  morale: 'Se crolla, il team se ne va.',
  hype: 'Attenzione del momento: porta utenti e alza la valutazione. Cala da sola.',
  green: 'Server a energia pulita: costi più bassi e reputazione.',
};

interface Props {
  g: GameState;
  onToggle: (a: ActionId) => void;
  onHire: (r: Role) => void;
  onFire: (r: Role) => void;
  onClose: () => void;
  onMenu: () => void;
}

export function Office({ g, onToggle, onHire, onFire, onClose, onMenu }: Props) {
  const [help, setHelp] = useState<Stat | null>(null);
  const sec = SECTORS[g.sector];
  const val = valuation(g);
  const rw = runway(g);
  const burn = monthlyCosts(g) - mrr(g);
  const fr = fundraiseStatus(g);
  const planCost = g.plan.reduce((a, x) => a + actionCost(g, x), 0);
  // La sede non torna indietro se la valutazione scende.
  const hq = Math.max(hqIndex(val), g.flags.hq ?? 0);
  const next = HQ[hq + 1];
  const toNext = next ? Math.min(1, Math.max(0, (val - HQ[hq].min) / (next.min - HQ[hq].min))) : 1;

  return (
    <div className="screen office">
      <header className="office-top">
        <button className="brand" onClick={onMenu} aria-label="Menu">
          <span className="brand-emoji">{sec.emoji}</span>
          <span>
            <b>{g.name}</b>
            <small>{monthLabel(g.month)}</small>
          </span>
        </button>
        <div className="cash">
          <small>Cassa</small>
          <b className={g.cash < burn * 3 ? 'warn' : ''}>{money(g.cash)}</b>
        </div>
      </header>

      <section className="hq-meter" aria-label={`Sede: ${HQ[hq].name}. Prossima: ${next?.name ?? 'nessuna'}`}>
        <div className="um-row">
          <span>Valutazione</span>
          <b>{money(val)}</b>
        </div>
        <ol className="hq-steps" aria-hidden="true">
          {HQ.map((h, i) => (
            <li key={h.name} className={i < hq ? 'done' : i === hq ? 'here' : ''}>
              <span className="hq-emoji">{h.emoji}</span>
              <span className="hq-name">{h.name}</span>
            </li>
          ))}
        </ol>
        <div className="um-track">
          <div className="um-fill" style={{ width: `${toNext * 100}%` }} />
        </div>
        <div className="um-row small muted">
          <span>{next ? `${next.emoji} ${next.name} a ${money(next.min)}` : 'Obiettivo raggiunto'}</span>
          <span>Tua quota {pct(g.equity)}</span>
        </div>
        <div className="um-row small muted">
          <span>Obiettivo finale: {money(GOAL)}</span>
          <span>La tua parte vale {money(val * g.equity)}</span>
        </div>
      </section>

      <section className="kpis">
        <div className="kpi">
          <small>Utenti</small>
          <b>{count(g.users)}</b>
          <Spark data={g.history.map((h) => h.users)} />
        </div>
        <div className="kpi">
          <small>Ricavi / mese</small>
          <b>{money(mrr(g))}</b>
          <Spark data={g.history.map((h) => h.mrr)} />
        </div>
        <div className="kpi">
          <small>Costi / mese</small>
          <b>{money(monthlyCosts(g))}</b>
          <span className={`chip ${rw === Infinity ? 'good' : rw < 4 ? 'bad' : ''}`}>{rw === Infinity ? 'In utile' : `Cassa per ${Math.floor(rw)} mesi`}</span>
        </div>
      </section>

      <section className="stats">
        {STAT_ORDER.map((k) => (
          <button key={k} className="stat" onClick={() => setHelp(help === k ? null : k)} aria-expanded={help === k}>
            <span className="stat-name">{STAT_LABELS[k]}</span>
            <span className="bar">
              <span className={`fill ${k} ${g[k] < 25 ? 'low' : ''}`} style={{ width: `${g[k]}%` }} />
            </span>
            <span className="stat-val">{Math.round(g[k])}</span>
          </button>
        ))}
        {help && <p className="help">{STAT_HELP[help]}</p>}
      </section>

      <section>
        <div className="section-head">
          <h2>Team · {teamSize(g)}</h2>
          <small className="muted">
            {money(SALARY)} al mese a testa · assunzioni {g.hiredThisMonth}/{MAX_HIRES_PER_MONTH}
          </small>
        </div>
        <div className="team">
          {(Object.keys(ROLES) as Role[]).map((r) => (
            <div key={r} className="role">
              <span className="role-emoji">{ROLES[r].emoji}</span>
              <span className="role-body">
                <b>{ROLES[r].name}</b>
                <small>{ROLES[r].does}</small>
              </span>
              <span className="stepper">
                <button onClick={() => onFire(r)} disabled={g.team[r] === 0 || teamSize(g) <= 1} aria-label={`Licenzia ${ROLES[r].name}`}>
                  −
                </button>
                <b>{g.team[r]}</b>
                <button onClick={() => onHire(r)} disabled={!canHire(g)} aria-label={`Assumi ${ROLES[r].name}`}>
                  +
                </button>
              </span>
            </div>
          ))}
        </div>
        <p className="small muted">Ogni assunzione costa {money(HIRE_COST)} subito. Licenziare abbassa il morale.</p>
      </section>

      <section>
        <div className="section-head">
          <h2>Cosa fate questo mese?</h2>
          <small className="muted">
            Scegli {ACTIONS_PER_MONTH} azioni · {g.plan.length}/{ACTIONS_PER_MONTH}
          </small>
        </div>
        <div className="actions">
          {ACTIONS.map((a) => {
            const on = g.plan.includes(a.id);
            const full = !on && g.plan.length >= ACTIONS_PER_MONTH;
            const cost = actionCost(g, a.id);
            return (
              <button key={a.id} className={`action ${on ? 'on' : ''}`} disabled={full} onClick={() => onToggle(a.id)} aria-pressed={on}>
                <span className="action-emoji">{a.emoji}</span>
                <span className="action-body">
                  <b>{a.name}</b>
                  <small>{a.id === 'investitori' ? fr.why : a.desc}</small>
                </span>
                <span className="action-cost">{cost ? money(cost) : 'gratis'}</span>
              </button>
            );
          })}
        </div>
      </section>

      <div className="sticky-cta">
        <button className="btn primary" onClick={onClose}>
          {g.plan.length === 0 ? 'Chiudi il mese senza azioni' : `Chiudi il mese · ${planCost ? money(planCost) : 'gratis'}`}
        </button>
      </div>
    </div>
  );
}
