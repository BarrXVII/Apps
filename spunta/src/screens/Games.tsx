import { lazy, Suspense } from 'react';
import { useStore } from '../lib/store';
import { CAPSULES } from '../lib/rewards';
import { isDoneOn, tasksForDay } from '../lib/tasks';
import { today } from '../lib/dates';
import { IconBack } from '../components/Icons';
import type { Nav } from '../App';

const Water = lazy(() => import('../games/Water'));
const Piggy = lazy(() => import('../games/Piggy'));
const Mood = lazy(() => import('../games/Mood'));
const Bubbles = lazy(() => import('../games/Bubbles'));
const Breathe = lazy(() => import('../games/Breathe'));
const Focus = lazy(() => import('../games/Focus'));
const Capsules = lazy(() => import('../games/Capsules'));
const Sleep = lazy(() => import('../games/Sleep'));

export type GameId = 'capsules' | 'bubbles' | 'water' | 'piggy' | 'mood' | 'focus' | 'breathe' | 'sleep';

export const GAMES: { id: GameId; emoji: string; name: string; desc: string; logs: string; colors: [string, string] }[] = [
  { id: 'capsules', emoji: '🎰', name: 'Macchina delle capsule', desc: 'Gira la manovella e scopri i collezionabili', logs: 'Collezione', colors: ['#ff6fb1', '#7c5cff'] },
  { id: 'bubbles', emoji: '🫧', name: 'Scoppia le bolle', desc: 'Spunta le cose di oggi', logs: 'Cose da fare', colors: ['#4dabf7', '#22d3ee'] },
  { id: 'water', emoji: '🥤', name: 'Riempi il bicchiere', desc: 'Versa e fermati sulla linea', logs: 'Acqua', colors: ['#339af0', '#3b5bdb'] },
  { id: 'piggy', emoji: '🐷', name: 'Salvadanaio', desc: 'Imbuca monete per segnare spese ed entrate', logs: 'Soldi', colors: ['#ffa8a8', '#f06595'] },
  { id: 'mood', emoji: '🎡', name: 'Ruota dell’umore', desc: 'Gira fino a come ti senti', logs: 'Umore', colors: ['#ffd43b', '#ff922b'] },
  { id: 'focus', emoji: '🌱', name: 'Piantina del focus', desc: 'Concentrati e falla crescere', logs: 'Focus', colors: ['#51cf66', '#2b8a3e'] },
  { id: 'breathe', emoji: '🌬️', name: 'Respira', desc: 'Un minuto di calma guidata', logs: 'Pausa', colors: ['#63e6be', '#1098ad'] },
  { id: 'sleep', emoji: '🌙', name: 'Luna del sonno', desc: 'Quanto hai dormito?', logs: 'Sonno', colors: ['#7048e8', '#1b1446'] },
];

export default function Games({ nav }: { nav: Nav }) {
  const s = useStore();
  const t = today();
  const caps = CAPSULES.reduce((n, c) => n + s.core.capsules[c], 0);
  const todo = tasksForDay(s.tasks, t).filter((x) => !isDoneOn(x, t)).length;
  const badge: Partial<Record<GameId, string>> = {
    capsules: caps ? `${caps} da aprire` : '',
    bubbles: todo ? `${todo} bolle` : '',
    water: `${s.days[t]?.water ?? 0} ml`,
    focus: s.days[t]?.focusMin ? `${s.days[t]!.focusMin} min` : '',
  };
  return (
    <div className="screen">
      <div>
        <h1>Giochi</h1>
        <p className="muted">Ogni gioco segna qualcosa nell’app e ti fa guadagnare punti.</p>
      </div>
      <div className="game-grid">
        {GAMES.map((g, i) => (
          <button key={g.id} className={`game-tile ${i === 0 ? 'wide' : ''}`} style={{ background: `linear-gradient(145deg, ${g.colors[0]}, ${g.colors[1]})` }} onClick={() => nav.game(g.id)}>
            {badge[g.id] && <span className="tag">{badge[g.id]}</span>}
            <span className="ge">{g.emoji}</span>
            <div style={i === 0 ? { flex: 1, marginLeft: 14 } : undefined}>
              <h3>{g.name}</h3>
              <p>{g.desc}</p>
              <p style={{ marginTop: 4, opacity: 0.8 }}>Segna: {g.logs}</p>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}

export function GameScreen({ id, onClose, nav }: { id: GameId; onClose: () => void; nav: Nav }) {
  const g = GAMES.find((x) => x.id === id)!;
  const C = { water: Water, piggy: Piggy, mood: Mood, breathe: Breathe, focus: Focus, capsules: Capsules, sleep: Sleep, bubbles: null }[id];
  return (
    <div className="game-screen" role="dialog" aria-modal="true" aria-label={g.name}>
      <div className="row">
        <button className="icon-btn" aria-label="Indietro" onClick={onClose}><IconBack /></button>
        <h2 className="grow">{g.emoji} {g.name}</h2>
      </div>
      <Suspense fallback={<div className="stage">⏳</div>}>
        {id === 'bubbles' ? <Bubbles onNewTask={() => nav.newTask()} /> : C ? <C /> : null}
      </Suspense>
    </div>
  );
}
