// Scoppia le bolle: ogni bolla è una cosa da fare di oggi. Scoppiarla la spunta.
import { useMemo, useState } from 'react';
import { toggleTask, useStore } from '../lib/store';
import { isDoneOn, tasksForDay } from '../lib/tasks';
import { today } from '../lib/dates';
import { confetti, play } from '../lib/feel';
import { DIFFICULTY } from '../lib/rewards';

export default function Bubbles({ onNewTask }: { onNewTask: () => void }) {
  const s = useStore();
  const t = today();
  const all = tasksForDay(s.tasks, t);
  const todo = all.filter((x) => !isDoneOn(x, t));
  const [popping, setPopping] = useState<string[]>([]);
  // Posizioni stabili per ogni bolla.
  const pos = useMemo(() => {
    const m = new Map<string, { x: number; y: number; size: number; delay: number }>();
    const ids = all.map((x) => x.id);
    ids.forEach((id, i) => {
      const cols = 3;
      const size = 96 + ((i * 37) % 30);
      const x = ((i % cols) / cols) * 100 + 4 + ((i * 13) % 9);
      const y = Math.floor(i / cols) * 120 + 20 + ((i * 29) % 30);
      m.set(id, { x, y, size, delay: (i * 0.37) % 2 });
    });
    return m;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [all.map((x) => x.id).join()]);

  const pop = (id: string, e: React.MouseEvent) => {
    const tk = s.tasks.find((x) => x.id === id)!;
    setPopping((p) => [...p, id]);
    play('pop');
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
    confetti({ x: r.left + r.width / 2, y: r.top + r.height / 2, count: tk.difficulty === 'epic' ? 120 : 40, colors: ['#a5d8ff', '#74c0fc', '#fff', DIFFICULTY[tk.difficulty].color.startsWith('var') ? '#b197fc' : DIFFICULTY[tk.difficulty].color] });
    setTimeout(() => {
      toggleTask(id, t);
      setPopping((p) => p.filter((x) => x !== id));
    }, 330);
  };

  const done = all.length - todo.length;
  return (
    <div className="stage" style={{ justifyContent: 'flex-start' }}>
      <p className="muted" style={{ textAlign: 'center' }}>Ogni bolla è una cosa da fare di oggi. Scoppiala quando l’hai fatta!</p>
      <div className="progress" style={{ width: '100%' }}><i style={{ width: `${all.length ? (done / all.length) * 100 : 0}%` }} /></div>
      <div className="bubble-field" style={{ height: Math.max(440, Math.ceil(todo.length / 3) * 125 + 60) }}>
        {todo.map((x) => {
          const p = pos.get(x.id)!;
          return (
            <button key={x.id} className={`bubble ${popping.includes(x.id) ? 'popped' : ''}`} style={{ left: `${Math.min(p.x, 68)}%`, top: p.y, width: p.size, height: p.size, animationDelay: `${p.delay}s` }} onClick={(e) => pop(x.id, e)} aria-label={`Fatto: ${x.title}`}>
              <span><span className="be">{x.emoji}</span>{x.title.length > 24 ? x.title.slice(0, 22) + '…' : x.title}</span>
            </button>
          );
        })}
        {todo.length === 0 && (
          <div className="empty" style={{ position: 'absolute', inset: 0, justifyContent: 'center' }}>
            <div className="big">{all.length ? '🎉' : '🫧'}</div>
            <p><b>{all.length ? 'Tutte scoppiate! Giornata completa.' : 'Nessuna bolla oggi.'}</b></p>
            <button className="btn primary sm" onClick={onNewTask}>Aggiungi una cosa da fare</button>
          </div>
        )}
      </div>
    </div>
  );
}
