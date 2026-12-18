import { valuation } from '../game/core';
import { ENDINGS } from '../game/endings';
import { currentEvent } from '../game/engine';
import { EVENT_MAP } from '../game/events';
import type { GameState } from '../game/types';
import { count, deltas, money, monthLabel, pct, type Delta } from './format';
import { Spark } from './Spark';

function Chips({ list }: { list: Delta[] }) {
  if (!list.length) return <p className="small muted">Nessun effetto immediato.</p>;
  return (
    <div className="chips">
      {list.map((d) => (
        <span key={d.key} className={`chip ${d.good ? 'good' : 'bad'}`}>
          {d.label} {d.text}
        </span>
      ))}
    </div>
  );
}

export function EventCard({ g, onChoose }: { g: GameState; onChoose: (i: number) => void }) {
  const ev = currentEvent(g);
  if (!ev) return null;
  const { event, text, choices } = ev;
  return (
    <div className="screen card-screen" key={event.id + g.month}>
      <p className="eyebrow">{monthLabel(g.month)}</p>
      <article className="event-card">
        <div className="who">
          <span className="who-emoji">{event.who.emoji}</span>
          <span>
            <b>{event.who.name}</b>
            <small>{event.who.role}</small>
          </span>
        </div>
        <h1>{event.title}</h1>
        <p className="event-text">{text}</p>
      </article>
      <div className="event-choices">
        {choices.map((c, i) => (
          <button key={i} className={`btn ${i === 0 ? 'choice-a' : 'choice-b'}`} onClick={() => onChoose(i)}>
            {c}
          </button>
        ))}
      </div>
    </div>
  );
}

export function ResultCard({ g, onNext }: { g: GameState; onNext: () => void }) {
  const r = g.result;
  if (!r) return null;
  const who = EVENT_MAP[r.eventId]?.who;
  return (
    <div className="screen card-screen">
      <p className="eyebrow">Hai scelto</p>
      <article className="event-card result">
        <p className="picked">“{r.choice}”</p>
        <div className="who small-who">
          <span className="who-emoji">{who?.emoji}</span>
          <b>{r.title}</b>
        </div>
        {r.text.split('\n').map((t, i) => (
          <p key={i} className="event-text">
            {t}
          </p>
        ))}
        <Chips list={deltas(r.before, r.after)} />
      </article>
      <div className="event-choices">
        <button className="btn primary" onClick={onNext}>
          Continua
        </button>
      </div>
    </div>
  );
}

export function ReportCard({ g, onNext }: { g: GameState; onNext: () => void }) {
  const r = g.report;
  if (!r) return null;
  const profit = r.revenue - r.costs;
  return (
    <div className="screen card-screen">
      <p className="eyebrow">Fine del mese</p>
      <h1>{monthLabel(r.month)}</h1>
      <div className="report-grid">
        <div>
          <small>Ricavi</small>
          <b>{money(r.revenue)}</b>
        </div>
        <div>
          <small>Costi</small>
          <b>{money(r.costs)}</b>
        </div>
        <div>
          <small>{profit >= 0 ? 'Utile' : 'Perdita'}</small>
          <b className={profit >= 0 ? 'good-t' : 'bad-t'}>{money(profit)}</b>
        </div>
        <div>
          <small>Nuovi utenti</small>
          <b className="good-t">+{count(r.newUsers)}</b>
        </div>
        <div>
          <small>Utenti persi</small>
          <b className="bad-t">−{count(r.lostUsers)}</b>
        </div>
        <div>
          <small>Valutazione</small>
          <b>{money(r.after.valuation)}</b>
        </div>
      </div>
      <div className="trend">
        <small>Valutazione nel tempo</small>
        <Spark data={g.history.map((h) => h.valuation)} w={300} h={56} />
      </div>
      <h3>Rispetto all’inizio del mese</h3>
      <Chips list={deltas(r.before, r.after)} />
      {r.notes.length > 0 && (
        <ul className="notes">
          {r.notes.map((n, i) => (
            <li key={i}>{n}</li>
          ))}
        </ul>
      )}
      <div className="news">
        <small>📰 Intanto, nel mondo</small>
        {r.news.map((n, i) => (
          <p key={i}>{n}</p>
        ))}
      </div>
      <div className="sticky-cta">
        <button className="btn primary" onClick={onNext}>
          Inizia il mese {r.month + 1} →
        </button>
      </div>
    </div>
  );
}

export function EndingCard({ g, onNew, onTitle }: { g: GameState; onNew: () => void; onTitle: () => void }) {
  const e = ENDINGS[g.ending!];
  const peak = Math.max(...g.history.map((h) => h.valuation), valuation(g));
  const shareText = `${e.emoji} ${e.title}: con “${g.name}” ho giocato ${g.month} mesi, raggiunto ${count(g.users)} utenti e una valutazione massima di ${money(peak)}. Riesci a fare di meglio? Gioca a Garage:`;
  const share = async () => {
    const url = location.href.split('#')[0];
    try {
      if (navigator.share) await navigator.share({ title: 'Garage', text: shareText, url });
      else {
        await navigator.clipboard.writeText(`${shareText} ${url}`);
        alert('Testo copiato! Incollalo dove vuoi.');
      }
    } catch {
      /* condivisione annullata */
    }
  };
  return (
    <div className={`screen card-screen ending ${e.good ? 'won' : 'lost'}`}>
      <div className="ending-emoji">{e.emoji}</div>
      <p className="eyebrow">{e.good ? 'Finale' : 'Game over'}</p>
      <h1>{e.title}</h1>
      <p className="event-text">{e.text(g)}</p>
      <div className="report-grid">
        <div>
          <small>Mesi</small>
          <b>{g.month}</b>
        </div>
        <div>
          <small>Utenti</small>
          <b>{count(g.users)}</b>
        </div>
        <div>
          <small>Valutazione max</small>
          <b>{money(peak)}</b>
        </div>
        <div>
          <small>Soldi raccolti</small>
          <b>{money(g.totalRaised)}</b>
        </div>
        <div>
          <small>Tua quota</small>
          <b>{pct(g.equity)}</b>
        </div>
        <div>
          <small>Team</small>
          <b>{Object.values(g.team).reduce((a, b) => a + b, 0)}</b>
        </div>
      </div>
      <div className="event-choices">
        <button className="btn primary" onClick={onNew}>
          Nuova startup
        </button>
        <button className="btn" onClick={share}>
          Condividi il risultato
        </button>
        <button className="link" onClick={onTitle}>
          Torna al menu
        </button>
      </div>
    </div>
  );
}
