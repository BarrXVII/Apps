import { useFun } from '../components/fun/FunContext';
import { BreathingWidget, GratitudeWidget, HabitsWidget, MoonWidget, WaterWidget } from '../components/fun/Widgets';
import { WIDGETS, moonPhase, type WidgetId } from '../lib/fun';
import { today } from '../lib/dates';
import { BLOOM } from '../lib/games';
import { HoroscopeWidget } from '../components/fun/Horoscope';

const GAMES = [
  { id: 'word', name: 'Parola del giorno', emoji: '🔤', desc: '5 lettere, 6 tentativi', cls: 'tile-lilac' },
  { id: 'quiz', name: 'Quiz', emoji: '🧠', desc: 'Quanto ne sai del ciclo?', cls: 'tile-coral' },
  { id: 'memory', name: 'Memory', emoji: '🃏', desc: 'Trova le coppie', cls: 'tile-mint' },
  { id: 'bubbles', name: 'Bolle', emoji: '🫧', desc: 'Scoppia e rilassati', cls: 'tile-peach' },
  { id: 'merge', name: 'Unisci i fiori', emoji: '🌸', desc: 'Dal seme alla luna piena', cls: 'tile-coral' },
  { id: 'puzzle', name: 'Puzzle', emoji: '🧩', desc: 'Ricomponi la luna', cls: 'tile-lilac' },
  { id: 'diff', name: 'Differenze', emoji: '🔎', desc: 'Trovane 5', cls: 'tile-peach' },
  { id: 'snake', name: 'Serpente di stelle', emoji: '🌟', desc: 'Raccogli le lune', cls: 'tile-mint' },
] as const;

export default function FunScreen() {
  const { fun, update, openTool } = useFun();
  const m = moonPhase();
  const toggleHome = (id: WidgetId) =>
    update((f) => ({ ...f, homeWidgets: f.homeWidgets.includes(id) ? f.homeWidgets.filter((x) => x !== id) : [...f.homeWidgets, id] }));
  const move = (id: WidgetId, dir: -1 | 1) =>
    update((f) => {
      const a = [...f.homeWidgets];
      const i = a.indexOf(id);
      const j = i + dir;
      if (i < 0 || j < 0 || j >= a.length) return f;
      [a[i], a[j]] = [a[j], a[i]];
      return { ...f, homeWidgets: a };
    });
  const wordDone = fun.word?.done && fun.word.date === today();
  const record = (id: string): string | null => {
    if (id === 'word' && wordDone) return 'Fatta oggi ✓';
    if (id === 'quiz' && fun.quizBest) return `Record ${fun.quizBest}/10`;
    if (id === 'bubbles' && fun.bubblesBest) return `Record ${fun.bubblesBest}`;
    if (id === 'merge' && fun.mergeBest) return `Record ${fun.mergeBest} · ${BLOOM[fun.mergeTop].emoji}`;
    if (id === 'snake' && fun.snakeBest) return `Record ${fun.snakeBest} 🌙`;
    if (id === 'puzzle' && fun.puzzleBest['3']) return `3×3 in ${fun.puzzleBest['3'].moves} mosse`;
    if (id === 'diff' && Object.keys(fun.diffBest).length) return `Record ${Math.min(...Object.values(fun.diffBest))}s`;
    return null;
  };

  return (
    <div className="fun">
      <header className="top">
        <div>
          <span className="eyebrow">{m.emoji} {m.name}</span>
          <h1 className="display">Svago</h1>
        </div>
      </header>

      <h2 className="section-title">🎮 Giochi</h2>
      <div className="bento">
        {GAMES.map((g) => (
          <button key={g.id} className={`tile ${g.cls} tile-btn game-tile`} onClick={() => openTool(g.id)}>
            <span className="game-emoji">{g.emoji}</span>
            <strong className="tile-mid display">{g.name}</strong>
            <span className="tile-sub">
              {record(g.id) ?? g.desc}
            </span>
            <span className="shape shape-circle" />
          </button>
        ))}
      </div>

      <h2 className="section-title">🧩 Widget</h2>
      <HoroscopeWidget />
      <MoonWidget />
      <BreathingWidget />
      <WaterWidget full />
      <HabitsWidget full />
      <GratitudeWidget full />

      <div className="card">
        <h3>🏠 Widget nella home</h3>
        <p className="muted small">Scegli quali vedere in fondo alla schermata Oggi e in che ordine.</p>
        {WIDGETS.map((w) => {
          const on = fun.homeWidgets.includes(w.id);
          const i = fun.homeWidgets.indexOf(w.id);
          return (
            <div key={w.id} className="group-pref">
              <span>{w.emoji} {w.name}</span>
              {on && (
                <>
                  <button className="icon-btn sm" disabled={i === 0} onClick={() => move(w.id, -1)} aria-label="Sposta su">↑</button>
                  <button className="icon-btn sm" disabled={i === fun.homeWidgets.length - 1} onClick={() => move(w.id, 1)} aria-label="Sposta giù">↓</button>
                </>
              )}
              <label className="toggle-row mini">
                <input type="checkbox" role="switch" checked={on} onChange={() => toggleHome(w.id)} aria-label={`${w.name} in home`} />
                <i className="switch" />
              </label>
            </div>
          );
        })}
      </div>
    </div>
  );
}
