import type { MouseEvent } from 'react';
import { DIFFICULTY } from '../lib/rewards';
import { toggleTask } from '../lib/store';
import { isDoneOn, isOverdue, repeatLabel, streakOf } from '../lib/tasks';
import { fmtDay, today, type ISODate } from '../lib/dates';
import type { Task } from '../lib/types';
import { confetti, play } from '../lib/feel';
import { IconCheck } from './Icons';
import { remindLabel } from '../lib/remind';

export function TaskRow({ t, d = today(), onOpen }: { t: Task; d?: ISODate; onOpen?: () => void }) {
  const done = isDoneOn(t, d);
  const diff = DIFFICULTY[t.difficulty];
  const streak = streakOf(t, d);
  const tick = (e: MouseEvent) => {
    e.stopPropagation();
    const nowDone = toggleTask(t.id, d);
    if (nowDone) {
      play(t.difficulty === 'epic' || t.difficulty === 'hard' ? 'success' : 'pop');
      const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
      confetti({ x: r.left + r.width / 2, y: r.top + r.height / 2, count: t.difficulty === 'epic' ? 160 : t.difficulty === 'hard' ? 90 : 36 });
    } else play('tick');
  };
  return (
    <div className={`task ${done ? 'done' : ''}`} onClick={onOpen} role={onOpen ? 'button' : undefined}>
      <div className="emo">{t.emoji}</div>
      <div className="grow">
        <div className="t-title">{t.title}</div>
        <div className="t-meta">
          <span className="diff" style={{ background: diff.color }}>{diff.label}</span>
          {t.time && <span>🕒 {t.time}</span>}
          {t.remind !== undefined && <span aria-label={`Promemoria: ${remindLabel(t.remind)}`}>⏰</span>}
          {repeatLabel(t) && <span>🔁 {repeatLabel(t)}</span>}
          {streak > 1 && <span>🔥 {streak}</span>}
          {isOverdue(t, d) ? <span className="overdue">Scaduta {fmtDay(t.due!, false).toLowerCase()}</span> : t.due && !done && t.due !== d ? <span>📅 {fmtDay(t.due)}</span> : null}
        </div>
      </div>
      <button className={`check ${done ? 'on' : ''}`} aria-label={done ? `Togli la spunta a ${t.title}` : `Spunta ${t.title}`} aria-pressed={done} onClick={tick}>
        <IconCheck />
      </button>
    </div>
  );
}
