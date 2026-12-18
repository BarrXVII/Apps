import { FLOWS } from '../lib/options';
import { itemById } from '../lib/insights';
import type { DayLog } from '../lib/types';

export default function LogSummary({ log }: { log: DayLog }) {
  return (
    <div className="log-summary card">
      {log.flow && <span className="chip on flow">🩸 {FLOWS.find((f) => f.id === log.flow)?.label}</span>}
      {[...log.symptoms, ...log.moods].map((id) => {
        const s = itemById(id);
        return s ? (
          <span key={id} className="chip on">
            {s.emoji} {s.label}
          </span>
        ) : null;
      })}
      {log.note && <p className="note">“{log.note}”</p>}
    </div>
  );
}
