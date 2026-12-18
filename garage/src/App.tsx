import { useEffect, useState } from 'react';
import { valuation } from './game/core';
import { ENDING_ORDER, ENDINGS } from './game/endings';
import { choose, closeMonth, continueAfterResult, fire, hire, newGame, nextMonth, togglePlan } from './game/engine';
import { clearGame, loadGame, loadMeta, recordEnding, saveGame, storageWorks, type Meta } from './game/save';
import type { GameState } from './game/types';
import { EndingCard, EventCard, ReportCard, ResultCard } from './ui/Cards';
import { Office } from './ui/Office';
import { Setup } from './ui/Setup';
import { money } from './ui/format';

type Screen = 'title' | 'setup' | 'game' | 'endings' | 'how';

export default function App() {
  const [game, setGame] = useState<GameState | null>(loadGame);
  const [screen, setScreen] = useState<Screen>('title');
  const [meta, setMeta] = useState<Meta>(loadMeta);
  const [canSave] = useState(storageWorks);

  // Salva a ogni cambiamento; a fine partita registra il finale.
  useEffect(() => {
    if (!game) return;
    if (game.stage === 'ended') {
      clearGame();
      if (!game.flags.recorded) {
        game.flags.recorded = 1;
        setMeta(recordEnding(game, Math.max(...game.history.map((h) => h.valuation), valuation(game))));
      }
    } else saveGame(game);
  }, [game]);

  // Ogni schermata riparte dall'alto.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [screen, game?.stage, game?.current, game?.month]);

  const update = (fn: (g: GameState) => GameState) => setGame((g) => (g ? fn(g) : g));

  if (screen === 'setup')
    return (
      <Setup
        onBack={() => setScreen('title')}
        onStart={(name, sector, founder) => {
          setGame(newGame(name, sector, founder));
          setScreen('game');
        }}
      />
    );

  if (screen === 'game' && game) {
    switch (game.stage) {
      case 'plan':
        return (
          <Office
            g={game}
            onToggle={(a) => update((g) => togglePlan(g, a))}
            onHire={(r) => update((g) => hire(g, r))}
            onFire={(r) => update((g) => fire(g, r))}
            onClose={() => update(closeMonth)}
            onMenu={() => setScreen('title')}
          />
        );
      case 'event':
        return <EventCard g={game} onChoose={(i) => update((g) => choose(g, i))} />;
      case 'result':
        return <ResultCard g={game} onNext={() => update(continueAfterResult)} />;
      case 'report':
        return <ReportCard g={game} onNext={() => update(nextMonth)} />;
      case 'ended':
        return (
          <EndingCard
            g={game}
            onNew={() => {
              setGame(null);
              setScreen('setup');
            }}
            onTitle={() => {
              setGame(null);
              setScreen('title');
            }}
          />
        );
    }
  }

  if (screen === 'endings')
    return (
      <div className="screen">
        <button className="link" onClick={() => setScreen('title')}>
          ← Indietro
        </button>
        <h1>Finali</h1>
        <p className="muted">
          Partite giocate: {meta.games} · Valutazione record: {money(meta.bestValuation)}
        </p>
        <div className="endings">
          {ENDING_ORDER.map((id) => {
            const e = ENDINGS[id];
            const n = meta.endings[id] ?? 0;
            return (
              <div key={id} className={`ending-tile ${n ? '' : 'locked'}`}>
                <span>{n ? e.emoji : '❔'}</span>
                <b>{n ? e.title : '???'}</b>
                <small>{n ? `${n} ${n === 1 ? 'volta' : 'volte'}` : 'Da scoprire'}</small>
              </div>
            );
          })}
        </div>
      </div>
    );

  if (screen === 'how')
    return (
      <div className="screen how">
        <button className="link" onClick={() => setScreen('title')}>
          ← Indietro
        </button>
        <h1>Come si gioca</h1>
        <p>Hai fondato una startup di intelligenza artificiale con 250.000 € e un’amica geniale, Sara. L’obiettivo: arrivare a una valutazione di <b>1 miliardo di euro</b> e trasformare il garage in un grattacielo 🏙️. A ogni traguardo la sede cresce: coworking, ufficio, un piano intero, campus.</p>
        <h3>Ogni mese</h3>
        <ol>
          <li>Assumi o licenzia persone del team.</li>
          <li>Scegli 2 azioni: addestrare il modello, fare marketing, cercare investitori…</li>
          <li>Arrivano dilemmi e imprevisti: ogni scelta ha conseguenze, a volte mesi dopo.</li>
          <li>Leggi il bilancio e passa al mese dopo.</li>
        </ol>
        <h3>Come si perde</h3>
        <p>Se finiscono i soldi, se la reputazione arriva a zero, se il team se ne va tutto, o se la sicurezza è così bassa che l’Autorità vi blocca. Dopo 5 anni la partita finisce comunque.</p>
        <h3>Consigli</h3>
        <ul>
          <li>Ogni round di investimento ti dà soldi ma riduce la tua quota.</li>
          <li>Hype e qualità alzano la valutazione. L’hype però cala da solo.</li>
          <li>Più utenti hai, più gli incidenti diventano probabili: non dimenticare la sicurezza.</li>
          <li>Ci sono 8 finali diversi. Trovali tutti!</li>
        </ul>
      </div>
    );

  // Titolo
  const playing = game && game.stage !== 'ended';
  const found = ENDING_ORDER.filter((id) => meta.endings[id]).length;
  return (
    <div className="screen title">
      <div className="hero">
        <img className="logo" src="./icon.svg" alt="" width="140" height="140" />
        <div className="hazard" />
        <h1 className="game-title">Garage</h1>
        <p className="tagline">Dal garage al grattacielo. Una startup di IA, mille dilemmi.</p>
      </div>
      <div className="menu">
        {playing && (
          <button className="btn primary" onClick={() => setScreen('game')}>
            Continua: {game!.name} · mese {game!.month}
          </button>
        )}
        <button
          className={`btn ${playing ? '' : 'primary'}`}
          onClick={() => {
            if (playing && !confirm(`Iniziare una nuova partita? “${game!.name}” andrà persa.`)) return;
            setScreen('setup');
          }}
        >
          Nuova partita
        </button>
        <button className="btn" onClick={() => setScreen('endings')}>
          Finali scoperti · {found}/{ENDING_ORDER.length}
        </button>
        <button className="btn ghost" onClick={() => setScreen('how')}>
          Come si gioca
        </button>
      </div>
      {!canSave && <p className="small warn-box">Questo browser non permette di salvare: la partita andrà persa se chiudi l’app.</p>}
      <p className="small muted foot">Personaggi, aziende e fatti sono inventati.</p>
    </div>
  );
}
