import { useEffect, useState } from 'react';
import { addDays, fromISO, MONTHS, today, WEEKDAYS_SHORT, weekStart } from '../lib/dates';
import { CAPSULE_INFO, CAPSULES, levelOf, levelTitle } from '../lib/rewards';
import { addWater, markReminded, setMood, undoWater, useStore } from '../lib/store';
import { isDoneOn, tasksForDay } from '../lib/tasks';
import { fmtMoney, report } from '../lib/money';
import { waterDue } from '../lib/reminders';
import { Ring } from '../components/Ring';
import { GoalTile, GoalsSheet } from '../components/Goals';
import { TaskRow } from '../components/TaskRow';
import { play } from '../lib/feel';
import type { Nav } from '../App';
import { MAIN_GOALS } from '../lib/types';
import { StepsCard } from '../components/StepsCard';
import { RecoverBanner, SafetyTips } from '../components/Recover';
import { HabitsToday } from '../components/Habits';
import { SubsAlerts } from '../components/Subs';
import { RecapCard } from '../components/Recap';
import { HomeAlerts } from '../components/HomeAlerts';
import { Actions, Section } from '../components/Ui';
import { scratchUnlocked } from '../lib/fun';
import { newPet, petNeed, petNow } from '../lib/pet';

export const MOODS = [
  { v: 1, e: '😫', l: 'Pessimo' },
  { v: 2, e: '😕', l: 'Così così' },
  { v: 3, e: '😐', l: 'Normale' },
  { v: 4, e: '🙂', l: 'Bene' },
  { v: 5, e: '🤩', l: 'Alla grande' },
];

function greeting() {
  const h = new Date().getHours();
  return h < 5 ? 'Notte fonda' : h < 13 ? 'Buongiorno' : h < 18 ? 'Buon pomeriggio' : 'Buonasera';
}

export default function Today({ nav }: { nav: Nav }) {
  const s = useStore();
  const t = today();
  const d = s.days[t] ?? { water: 0 };
  const st = s.core.settings;
  const lv = levelOf(s.core.xp);
  const list = tasksForDay(s.tasks, t).sort((a, b) => Number(isDoneOn(a, t)) - Number(isDoneOn(b, t)));
  const done = list.filter((x) => isDoneOn(x, t)).length;
  const month = report(s.money, 'month', t);
  const caps = CAPSULES.reduce((n, c) => n + s.core.capsules[c], 0);
  const [, tick] = useState(0);
  useEffect(() => {
    const i = setInterval(() => tick((x) => x + 1), 60_000);
    return () => clearInterval(i);
  }, []);
  const due = waterDue(s);
  const [goalsOpen, setGoalsOpen] = useState(false);
  const goals = s.core.goals.filter((g) => g.on && !MAIN_GOALS.includes(g.id));
  const GOAL_GAME: Record<string, 'steps' | 'fruit'> = { steps: 'steps', fruit: 'fruit' };
  const now = fromISO(t);
  const ws = weekStart(t);
  const scratchOpen = scratchUnlocked(s, t);
  const scratchDone = s.core.scratch?.d === t && s.core.scratch.done;
  const petWants = !!petNeed(petNow(s.core.pet ?? newPet()));

  return (
    <div className="screen">
      <div className="hello">
        <div>
          <div className="date">{['domenica', 'lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato'][now.getDay()]} {now.getDate()} {MONTHS[now.getMonth()].toLowerCase()}</div>
          <h1>{greeting()}{s.core.name ? `, ${s.core.name}` : ''}</h1>
        </div>
        <button className="avatar" onClick={nav.settings} aria-label="Profilo e impostazioni">
          {(s.core.name || '✓').slice(0, 1).toUpperCase()}
          <small>Lv {lv.level}</small>
        </button>
      </div>
      <RecoverBanner />
      <SafetyTips />
      <SubsAlerts />
      <HomeAlerts nav={nav} />

      <Actions
        items={[
          { id: 'water', emoji: '💧', label: `Bevi ${st.glassMl} ml`, sub: `${(d.water / 1000).toLocaleString('it-IT', { maximumFractionDigits: 2 })} L su ${(st.waterGoal / 1000).toLocaleString('it-IT')}`, color: '#339af0', onClick: () => { addWater(st.glassMl); play('water'); } },
          { id: 'task', emoji: '✅', label: 'Nuova cosa da fare', sub: list.length ? `${done}/${list.length} fatte oggi` : 'Niente in lista', color: '#7c5cff', onClick: () => nav.newTask() },
          { id: 'spend', emoji: '💸', label: 'Segna una spesa', sub: `Mese: ${fmtMoney(month.expense, true)}`, color: '#f06595', onClick: () => nav.tab('money', 'add') },
          { id: 'mood', emoji: d.mood ? MOODS[d.mood - 1].e : '😊', label: 'Umore', sub: d.mood ? MOODS[d.mood - 1].l : 'Come stai?', color: '#fcc419', onClick: () => nav.game('mood') },
          { id: 'scratch', emoji: '🎟️', label: 'Gratta e vinci', sub: scratchDone ? 'Torna domani' : scratchOpen ? 'Pronto!' : 'Fai una cosa', badge: scratchOpen && !scratchDone ? '1' : undefined, color: '#e64980', onClick: () => nav.game('scratch') },
          { id: 'pippo', emoji: '🦜', label: 'Pippo', sub: petWants ? 'Ha bisogno di te' : 'Casetta', badge: petWants ? '!' : undefined, color: '#20c997', onClick: () => nav.game('house') },
        ]}
      />

      {due && (
        <div className="banner">
          <span style={{ fontSize: '1.6rem' }}>💧</span>
          <span className="grow">È ora di bere un bicchiere d’acqua</span>
          <button className="btn sm primary" onClick={() => { addWater(st.glassMl); play('water'); }}>+{st.glassMl} ml</button>
          <button className="icon-btn" aria-label="Più tardi" onClick={markReminded}>⏰</button>
        </div>
      )}

      <Section icon="✅" title={<>Da fare oggi {list.length > 0 && <span className="muted small num">{done}/{list.length}</span>}</>} action={{ label: 'Tutte ›', onClick: () => nav.tab('tasks') }} />
      {list.length === 0 ? (
        <div className="card empty">
          <div className="big">🌤️</div>
          <p>Niente in lista per oggi.</p>
          <button className="btn primary sm" onClick={() => nav.newTask()}>Aggiungi una cosa da fare</button>
        </div>
      ) : (
        <div className="col">
          {list.length > 0 && <div className="progress"><i style={{ width: `${(done / list.length) * 100}%` }} /></div>}
          {list.slice(0, 6).map((x) => <TaskRow key={x.id} t={x} onOpen={() => nav.editTask(x.id)} />)}
          {list.length > 6 && <button className="link" onClick={() => nav.tab('tasks')}>Altre {list.length - 6}…</button>}
        </div>
      )}


      <Section icon="🎯" title="Obiettivi di oggi" hint="Acqua e passi sempre, più quelli che scegli tu." action={{ label: 'Scegli', onClick: () => setGoalsOpen(true) }} />
      <div className="card water-card">
        <Ring value={d.water / st.waterGoal} size={112} colors={['#74c0fc', '#3b5bdb']}>
          <div>
            <div style={{ fontSize: '1.6rem' }}>💧</div>
            <div className="num" style={{ fontWeight: 800, fontSize: '0.9rem' }}>{(d.water / 1000).toLocaleString('it-IT', { maximumFractionDigits: 2 })} L</div>
          </div>
        </Ring>
        <div className="grow col">
          <h3>Acqua</h3>
          <p className="muted small">{d.water >= st.waterGoal ? 'Obiettivo raggiunto! 🎉' : `Mancano ${st.waterGoal - d.water} ml · ${Math.ceil((st.waterGoal - d.water) / st.glassMl)} bicchieri`}</p>
          <div className="row">
            <button className="btn primary sm grow" onClick={() => { addWater(st.glassMl); play('water'); }}>+ {st.glassMl} ml</button>
            <button className="icon-btn" aria-label="Riempi il bicchiere (gioco)" onClick={() => nav.game('water')}>🥤</button>
            {d.water > 0 && <button className="icon-btn" aria-label="Annulla l’ultimo" onClick={() => undoWater()}>↩️</button>}
          </div>
        </div>
      </div>

      <StepsCard nav={nav} />
      {goals.length ? (
        <div className="goal-grid">
          {goals.map((g) => <GoalTile key={g.id} g={g} onPlay={() => nav.game(GOAL_GAME[g.id] ?? 'balloon', g.id)} />)}
        </div>
      ) : (
        <button className="card tight row" onClick={() => setGoalsOpen(true)}><span style={{ fontSize: '1.6rem' }}>🎯</span><span className="grow" style={{ textAlign: 'left' }}>Scegli altri obiettivi: frutta, lettura, stretching, diario…</span></button>
      )}
      {goalsOpen && <GoalsSheet onClose={() => setGoalsOpen(false)} />}

      <Section icon="🔥" title="Abitudini" action={{ label: 'Tutte ›', onClick: () => nav.tab('tasks', 'habits') }} />
      <HabitsToday onOpen={() => nav.tab('tasks', 'habits')} />

      <div className="card col">
        <div className="row between">
          <h3>😊 Come ti senti oggi?</h3>
          <button className="link" onClick={() => nav.game('mood')}>Ruota 🎡</button>
        </div>
        <div className="mood-row">
          {MOODS.map((m) => (
            <button key={m.v} className={d.mood === m.v ? 'on' : ''} aria-label={m.l} aria-pressed={d.mood === m.v} onClick={() => { setMood(m.v, d.moodNote); play('pop'); }}>{m.e}</button>
          ))}
        </div>
      </div>


      <Section icon="📈" title="I tuoi progressi" hint="Livello, capsule, soldi e com’è andata la settimana." />
      <div className="card grad col" style={{ gap: 12 }}>
        <div className="row between">
          <div>
            <div className="muted small" style={{ fontWeight: 700 }}>Livello {lv.level} · {levelTitle(lv.level)}</div>
            <h2 className="num">{lv.into} / {lv.need} XP</h2>
          </div>
          <button className="btn sm" style={{ background: 'var(--surface-solid)', color: 'var(--text)' }} onClick={() => nav.tab('collection')}>
            {caps > 0 ? `Apri ${caps} 🎁` : 'Collezione'}
          </button>
        </div>
        <div className="xpbar"><i style={{ width: `${lv.pct * 100}%` }} /></div>
        <div className="capsule-strip">
          {CAPSULES.map((c) => (
            <span key={c} className="capsule-pill" title={CAPSULE_INFO[c].label}>{CAPSULE_INFO[c].emoji} {s.core.capsules[c]}</span>
          ))}
          <span className="capsule-pill">✨ {s.core.dust}</span>
        </div>
      </div>

      <div className="grid2">
        <button className="card stat-tile" onClick={() => nav.tab('money')}>
          <span className="ic">💸</span>
          <span className="muted small">Uscite del mese</span>
          <span className="big num amount-out">{fmtMoney(month.expense, true)}</span>
          <span className="small muted">Saldo {fmtMoney(month.balance, true)}</span>
        </button>
        <button className="card stat-tile" onClick={() => nav.game('focus')}>
          <span className="ic">🌱</span>
          <span className="muted small">Focus oggi</span>
          <span className="big num">{d.focusMin ?? 0} min</span>
          <span className="small muted">Fai crescere la piantina</span>
        </button>
      </div>

      <RecapCard />

      <div className="card col">
        <h3>Questa settimana</h3>
        <div className="week-dots">
          {WEEKDAYS_SHORT.map((w, i) => {
            const day = addDays(ws, i);
            const rec = s.days[day];
            const all = tasksForDay(s.tasks, day);
            const full = (rec?.water ?? 0) >= st.waterGoal;
            const tasksOk = all.length > 0 && all.every((x) => isDoneOn(x, day));
            return (
              <div key={i} className={day === t ? 'today' : ''}>
                <span>{w}</span>
                <span className={`dot ${full ? 'full' : ''}`} title="Acqua">{full ? '💧' : ''}</span>
                <span className="dot" title="Umore">{rec?.mood ? MOODS[rec.mood - 1].e : ''}</span>
                <span className="dot" title="Cose da fare">{tasksOk ? '✅' : ''}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
