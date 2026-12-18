// In "Oggi": cibi che scadono e manutenzioni da fare.
import { useStore } from '../lib/store';
import { expiringSoon, expiryLabel } from '../lib/pantry';
import { dueLabel, maintDue } from '../lib/maint';
import { IconNext } from './Icons';
import { giftReady, isAsleep, NEEDS, petNeed, petNow } from '../lib/pet';
import { today } from '../lib/dates';
import type { Nav } from '../App';

export function HomeAlerts({ nav }: { nav: Nav }) {
  const s = useStore();
  const food = expiringSoon(s.pantry, undefined, 2);
  const mt = maintDue(s.maint);
  const pv = s.core.pet ? petNow(s.core.pet) : null;
  const need = pv && !isAsleep() ? petNeed(pv) : null;
  const gift = pv && s.core.pet!.gift !== today() && giftReady(pv);
  const n = need ? NEEDS.find((x) => x.id === need)! : null;
  if (!food.length && !mt.length && !n && !gift) return null;
  return (
    <div className="card col home-alerts" style={{ gap: 8 }}>
      {(n || gift) && (
        <button className="row link-row" onClick={() => nav.game('house')}>
          <span style={{ fontSize: '1.6rem' }}>{n ? n.emoji : '🎁'}</span>
          <span className="grow small">
            <b>{n ? `Pippo: «${n.low}»` : 'Pippo ha un regalo per te'}</b><br />
            <span className="muted">{n ? `${n.label} al ${Math.round(pv![need!])}%: passa a trovarlo nella sua casetta` : 'Sta benissimo: vai a ritirarlo nella casetta'}</span>
          </span>
          <IconNext />
        </button>
      )}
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
