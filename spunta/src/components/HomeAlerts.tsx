// In "Oggi": cibi che scadono e manutenzioni da fare.
import { useStore } from '../lib/store';
import { expiringSoon, expiryLabel } from '../lib/pantry';
import { dueLabel, maintDue } from '../lib/maint';
import { IconNext } from './Icons';
import type { Nav } from '../App';

export function HomeAlerts({ nav }: { nav: Nav }) {
  const s = useStore();
  const food = expiringSoon(s.pantry, undefined, 2);
  const mt = maintDue(s.maint);
  if (!food.length && !mt.length) return null;
  return (
    <div className="card col home-alerts" style={{ gap: 8 }}>
      {food.length > 0 && (
        <button className="row link-row" onClick={() => nav.game('pantry')}>
          <span style={{ fontSize: '1.6rem' }}>🥫</span>
          <span className="grow small">
            <b>Da usare presto</b><br />
            <span className="muted">{food.slice(0, 3).map((f) => `${f.emoji} ${f.name} (${expiryLabel(f).toLowerCase()})`).join(' · ')}{food.length > 3 ? ` e altre ${food.length - 3}` : ''}</span>
          </span>
          <IconNext />
        </button>
      )}
      {mt.length > 0 && (
        <button className="row link-row" onClick={() => nav.game('maint')}>
          <span style={{ fontSize: '1.6rem' }}>🔧</span>
          <span className="grow small">
            <b>Scadenze</b><br />
            <span className="muted">{mt.slice(0, 3).map((m) => `${m.emoji} ${m.name}: ${dueLabel(m).toLowerCase()}`).join(' · ')}</span>
          </span>
          <IconNext />
        </button>
      )}
    </div>
  );
}
