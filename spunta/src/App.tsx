import { useEffect, useMemo, useRef, useState } from 'react';
import { checkLimitRewards, dailyChecks, getState, initStore, subscribeStore, toast, useStore } from './lib/store';
import { checkTaskAlarms } from './lib/remind';
import { startLiveSync } from './lib/liveSync';
import { applyTheme } from './lib/themes';
import { claudeHost } from './lib/platform';
import { notifyWater, waterDue } from './lib/reminders';
import { CAPSULES } from './lib/rewards';
import { isDoneOn, tasksForDay } from './lib/tasks';
import { today } from './lib/dates';
import Today from './screens/Today';
import Tasks, { TaskSheet } from './screens/Tasks';
import Money from './screens/Money';
import Games, { GameScreen, type GameId } from './screens/Games';
import Collection from './screens/Collection';
import Settings from './screens/Settings';
import Onboarding from './screens/Onboarding';
import { FxLayer } from './components/Fx';
import Pippo from './components/Pippo';
import { WalkPill } from './components/StepsCard';
import { Brief, briefDue } from './components/Brief';
import { IconCollection, IconGames, IconMoney, IconTasks, IconToday } from './components/Icons';

export type Tab = 'today' | 'tasks' | 'games' | 'money' | 'collection';
export interface Nav {
  /** Apre una sezione; per "Da fare" anche la vista (es. abitudini). */
  tab: (t: Tab, view?: string) => void;
  game: (g: GameId, arg?: string) => void;
  settings: () => void;
  newTask: (due?: string) => void;
  editTask: (id: string) => void;
}
export interface UiState {
  tab?: Tab;
}

export default function App({ initial = {} }: { initial?: UiState }) {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    initStore().then(() => {
      setReady(true);
      startLiveSync(subscribeStore);
    });
  }, []);
  return ready ? <Main initial={initial} /> : <div className="loading"><div className="bg-blobs"><i /><i /><i /></div>✓</div>;
}

function Main({ initial }: { initial: UiState }) {
  const s = useStore();
  const [tab, setTab] = useState<Tab>(initial.tab ?? 'today');
  const [game, setGame] = useState<{ id: GameId; arg?: string } | null>(null);
  const [settings, setSettings] = useState(false);
  const [view, setView] = useState<string | undefined>(undefined);
  const [taskSheet, setTaskSheet] = useState<string | null | undefined>(undefined); // undefined = chiuso, null = nuova
  const [taskDue, setTaskDue] = useState<string | undefined>();
  const [brief, setBrief] = useState(false);
  const closeBrief = useMemo(() => () => setBrief(false), []);
  // "Oggi in 10 secondi" alla prima apertura del giorno (anche se l'app resta aperta fino a domani).
  useEffect(() => {
    if (!s.core.onboarded) return;
    const check = () => { if (document.visibilityState === 'visible' && briefDue()) setBrief(true); };
    const t0 = setTimeout(check, 700);
    const i = setInterval(check, 60_000);
    document.addEventListener('visibilitychange', check);
    const show = () => setBrief(true);
    addEventListener('spunta-brief', show);
    return () => { clearTimeout(t0); clearInterval(i); document.removeEventListener('visibilitychange', check); removeEventListener('spunta-brief', show); };
  }, [s.core.onboarded]);
  const [systemDark, setSystemDark] = useState(() => matchMedia?.('(prefers-color-scheme: dark)').matches ?? false);

  useEffect(() => {
    claudeHost()?.hot?.snapshot?.(() => ({ tab }));
  }, [tab]);

  useEffect(() => {
    const mq = matchMedia?.('(prefers-color-scheme: dark)');
    const f = (e: MediaQueryListEvent) => setSystemDark(e.matches);
    mq?.addEventListener?.('change', f);
    return () => mq?.removeEventListener?.('change', f);
  }, []);
  useEffect(() => applyTheme(s.core.settings, systemDark), [s.core.settings, systemDark]);

  // Premi per i periodi chiusi dentro i limiti di spesa (all'apertura e al cambio di giorno).
  useEffect(() => {
    const t0 = setTimeout(() => checkLimitRewards(), 1500);
    const i = setInterval(() => {
      checkLimitRewards();
      dailyChecks();
    }, 10 * 60_000);
    return () => {
      clearTimeout(t0);
      clearInterval(i);
    };
  }, []);

  // Promemoria dell'acqua mentre l'app è aperta (anche in secondo piano).
  const notified = useRef(0);
  useEffect(() => {
    const check = () => {
      const st = getState();
      if (waterDue(st) && Date.now() - notified.current > st.core.settings.waterReminder.everyMin * 60_000) {
        notified.current = Date.now();
        if (document.visibilityState === 'hidden') notifyWater();
      }
    };
    const i = setInterval(check, 60_000);
    return () => clearInterval(i);
  }, []);

  // Promemoria delle cose da fare mentre l'app è aperta (ad app chiusa ci pensa il Calendario o l'app Promemoria).
  useEffect(() => {
    const check = () => checkTaskAlarms(getState().tasks, (text) => toast(text, '⏰'));
    const t0 = setTimeout(check, 3000);
    const i = setInterval(check, 30_000);
    return () => {
      clearTimeout(t0);
      clearInterval(i);
    };
  }, []);

  const nav: Nav = useMemo(
    () => ({
      tab: (t, v) => { setGame(null); setView(v); setTab(t); scrollTo({ top: 0 }); },
      game: (id, arg) => setGame({ id, arg }),
      settings: () => setSettings(true),
      newTask: (due) => { setTaskDue(due); setTaskSheet(null); },
      editTask: (id) => setTaskSheet(id),
    }),
    []
  );

  if (!s.core.onboarded) return (<><div className="bg-blobs"><i /><i /><i /></div><Onboarding /><FxLayer /></>);

  const caps = CAPSULES.reduce((n, c) => n + s.core.capsules[c], 0);
  const t = today();
  const todo = tasksForDay(s.tasks, t).filter((x) => !isDoneOn(x, t)).length;
  const TABS: { id: Tab; label: string; Icon: () => React.ReactElement; badge?: number }[] = [
    { id: 'today', label: 'Oggi', Icon: IconToday },
    { id: 'tasks', label: 'Da fare', Icon: IconTasks, badge: todo },
    { id: 'games', label: 'Giochi', Icon: IconGames },
    { id: 'money', label: 'Soldi', Icon: IconMoney },
    { id: 'collection', label: 'Collezione', Icon: IconCollection, badge: caps },
  ];

  return (
    <>
      <div className="bg-blobs"><i /><i /><i /></div>
      <main className="app" key={tab}>
        {tab === 'today' && <Today nav={nav} />}
        {tab === 'tasks' && <Tasks nav={nav} initialView={view} />}
        {tab === 'games' && <Games nav={nav} />}
        {tab === 'money' && <Money nav={nav} initialView={view} />}
        {tab === 'collection' && <Collection nav={nav} />}
      </main>
      <div className="dock">
      <nav className="tabbar" aria-label="Sezioni">
        {TABS.map(({ id, label, Icon, badge }) => (
          <button key={id} className={`${tab === id ? 'on' : ''} ${id === 'games' ? 'center' : ''}`} aria-current={tab === id ? 'page' : undefined} onClick={() => nav.tab(id)}>
            {id === 'games' ? <span className="fab"><Icon /></span> : <Icon />}
            {label}
            {!!badge && id !== 'games' && <span className="badge num">{badge > 99 ? '99+' : badge}</span>}
          </button>
        ))}
      </nav>
      {/* Pippo sta dentro lo stesso blocco della barra: così poggia sempre sul suo bordo, senza misure. */}
      <Pippo nav={nav} />
      </div>
      {game && <GameScreen id={game.id} arg={game.arg} nav={nav} onClose={() => setGame(null)} />}
      {settings && <Settings onClose={() => setSettings(false)} />}
      {taskSheet !== undefined && <TaskSheet id={taskSheet} due={taskDue} onClose={() => setTaskSheet(undefined)} />}
      <WalkPill nav={nav} />
      {brief && !game && <Brief nav={nav} onClose={closeBrief} />}
      <FxLayer />
    </>
  );
}
