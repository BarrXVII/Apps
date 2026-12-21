import { useCallback, useEffect, useMemo, useState } from 'react';
import { getAllLogs, getSettings, initStorage, storageKind } from './lib/db';
import { claudeHost } from './lib/platform';
import type { DayLog, Settings } from './lib/types';
import { cycleStats } from './lib/cycle';
import { findInsights } from './lib/insights';
import { dueReminders, markFired, notify, type DueReminder } from './lib/reminders';
import Onboarding from './screens/Onboarding';
import Home from './screens/Home';
import CalendarScreen from './screens/CalendarScreen';
import StatsScreen from './screens/StatsScreen';
import SettingsScreen from './screens/SettingsScreen';
import DayLogSheet from './components/DayLogSheet';
import { Blob, IconCalendar, IconProfile, IconStats, IconToday } from './components/Icons';
import { today, type ISODate } from './lib/dates';
import { saveSettings } from './lib/db';
import { normalizePregnancy } from './lib/pregnancy';
import { activatePregnancy, undoPregnancy } from './lib/pregnancyActions';
import { appearanceOf, type Pregnancy } from './lib/types';
import { applyAppearance } from './lib/themes';
import PregnancyHome from './screens/PregnancyHome';
import PregnancyVisits from './screens/PregnancyVisits';
import PregnancyTools from './screens/PregnancyTools';
import PregnancyLogSheet from './components/PregnancyLogSheet';
import { IconChecklist, IconGame, IconTimer } from './components/Icons';
import { FunContext, type FunCtx, type ToolId } from './components/fun/FunContext';
import { funOf, type FunData } from './lib/fun';
import { PHASES } from './lib/phases';
import { infoForDate } from './lib/cycle';
import { pregnancyStatus, weekInfo } from './lib/pregnancy';
import FunScreen from './screens/FunScreen';
import Breathing from './components/fun/Breathing';
import Quiz from './components/fun/Quiz';
import Memory from './components/fun/Memory';
import Bubbles from './components/fun/Bubbles';
import WordGame from './components/fun/WordGame';
import { useRef } from 'react';
import MergeGame from './components/fun/MergeGame';
import SlidePuzzle from './components/fun/SlidePuzzle';
import Differences from './components/fun/Differences';
import StarSnake from './components/fun/StarSnake';
import Horoscope from './components/fun/Horoscope';
import { celebrate, installReveal, installTapEffects, setMotion } from './lib/motion';

type Tab = 'home' | 'calendar' | 'stats' | 'settings' | 'visits' | 'tools' | 'fun';

const TABS: { id: Tab; label: string; Icon: () => React.ReactElement }[] = [
  { id: 'home', label: 'Oggi', Icon: IconToday },
  { id: 'calendar', label: 'Calendario', Icon: IconCalendar },
  { id: 'stats', label: 'Analisi', Icon: IconStats },
  { id: 'fun', label: 'Svago', Icon: IconGame },
  { id: 'settings', label: 'Profilo', Icon: IconProfile },
];

const PREG_TABS: typeof TABS = [
  { id: 'home', label: 'Oggi', Icon: IconToday },
  { id: 'visits', label: 'Visite', Icon: IconChecklist },
  { id: 'tools', label: 'Strumenti', Icon: IconTimer },
  { id: 'fun', label: 'Svago', Icon: IconGame },
  { id: 'settings', label: 'Profilo', Icon: IconProfile },
];

export interface UiState {
  tab?: Tab;
  editing?: ISODate | null;
}

export default function App({ initial = {} }: { initial?: UiState }) {
  const [settings, setSettings] = useState<Settings | null>(null);
  const [logs, setLogs] = useState<DayLog[]>([]);
  const [tab, setTab] = useState<Tab>(initial.tab ?? 'home');
  const [editing, setEditing] = useState<ISODate | null>(initial.editing ?? null);
  const [storageReady, setStorageReady] = useState(false);

  // Su claude.ai, un aggiornamento della pagina ripristina scheda e giorno aperti.
  useEffect(() => {
    claudeHost()?.hot?.snapshot?.(() => ({ tab, editing }));
  }, [tab, editing]);
  const [banners, setBanners] = useState<DueReminder[]>([]);

  const reload = useCallback(async () => {
    const [s, l] = await Promise.all([getSettings(), getAllLogs()]);
    setSettings(s);
    setLogs(l);
  }, []);

  useEffect(() => {
    initStorage().then(() => {
      setStorageReady(true);
      reload();
    });
  }, [reload]);

  const pregnancy = useMemo(() => (settings?.pregnancy ? normalizePregnancy(settings.pregnancy) : null), [settings]);
  const [pregLogOpen, setPregLogOpen] = useState(false);
  const tabs = pregnancy ? PREG_TABS : TABS;

  // Tema, modalità e preferenze su tutta la pagina (anche finestre e fogli).
  const appearance = useMemo(() => appearanceOf(settings), [settings]);
  const [systemDark, setSystemDark] = useState(() => window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false);
  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-color-scheme: dark)');
    if (!mq) return;
    const on = () => setSystemDark(mq.matches);
    mq.addEventListener?.('change', on);
    return () => mq.removeEventListener?.('change', on);
  }, []);
  useEffect(() => {
    applyAppearance(settings, systemDark);
    setMotion(appearance.animations, appearance.motion);
  }, [settings, systemDark, appearance]);
  useEffect(() => installTapEffects(), []);
  // Card che entrano allo scorrimento (si riaggancia a ogni cambio di scheda).
  const mainRef = useRef<HTMLElement>(null);
  // Direzione della transizione tra schede: verso destra o verso sinistra.
  const [slideDir, setSlideDir] = useState<'l' | 'r'>('r');
  const loaded = !!settings?.onboarded && storageReady;
  useEffect(() => {
    const el = mainRef.current;
    if (!el || !loaded) return;
    return installReveal(el);
  }, [tab, loaded, !!pregnancy]);
  // Cambiando modalità si torna a "Oggi".
  const mode = pregnancy ? 'p' : 'c';
  const [lastMode, setLastMode] = useState(mode);
  if (settings && mode !== lastMode) {
    setLastMode(mode);
    setTab('home');
    window.scrollTo(0, 0);
  }

  // Svago: aggiornamenti sempre sull'ultima versione delle impostazioni.
  const settingsRef = useRef(settings);
  settingsRef.current = settings;
  const [tool, setTool] = useState<ToolId | null>(null);
  const updateFun = useCallback((fn: (f: FunData) => FunData) => {
    const cur = settingsRef.current;
    if (!cur) return;
    const next = { ...cur, fun: fn(funOf(cur)) };
    settingsRef.current = next;
    setSettings(next);
    saveSettings(next);
  }, []);

  const savePregnancy = useCallback(
    async (p: Pregnancy) => {
      if (!settings) return;
      const next = { ...settings, pregnancy: p };
      setSettings(next); // subito a schermo, poi su disco
      await saveSettings(next);
    },
    [settings]
  );

  const stats = useMemo(() => (settings ? cycleStats(logs, settings) : null), [logs, settings]);
  const logMap = useMemo(() => new Map(logs.map((l) => [l.date, l])), [logs]);
  const lastMeasures = useMemo(() => {
    const out: Partial<Record<'temp' | 'weight' | 'sleep' | 'activity', number>> = {};
    for (const l of [...logs].sort((a, b) => (a.date < b.date ? 1 : -1))) {
      for (const k of ['temp', 'weight', 'sleep', 'activity'] as const) if (out[k] === undefined && l.measures?.[k] !== undefined) out[k] = l.measures[k];
    }
    return out;
  }, [logs]);
  const insights = useMemo(() => (stats ? findInsights(logs, stats) : []), [logs, stats]);

  // Controlla i promemoria all'apertura, al ritorno sull'app e ogni minuto.
  useEffect(() => {
    if (!settings?.onboarded || !stats || settings.pregnancy) {
      setBanners([]);
      return;
    }
    const check = async () => {
      const due = dueReminders(settings, stats, logMap);
      const inApp: DueReminder[] = [];
      for (const d of due) {
        if (!(await notify(d))) inApp.push(d);
        else markFired(d.key);
      }
      setBanners(inApp);
    };
    check();
    const id = setInterval(check, 60_000);
    const onVis = () => document.visibilityState === 'visible' && check();
    document.addEventListener('visibilitychange', onVis);
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [settings, stats, logMap]);

  const funCtx: FunCtx | null = (() => {
    if (!settings || !stats) return null;
    let tip: FunCtx['tip'] = null;
    let phase: FunCtx['phase'] = pregnancy ? 'pregnancy' : null;
    if (pregnancy) {
      const ps = pregnancyStatus(pregnancy);
      tip = { title: `Settimana ${ps.currentWeek}`, text: weekInfo(Math.max(4, ps.currentWeek)).mom };
    } else {
      const ti = infoForDate(today(), stats);
      if (ti) {
        phase = ti.phase;
        const ph = PHASES[ti.phase];
        tip = { title: `${ph.emoji} ${ph.name}`, text: ph.tips[ti.day % ph.tips.length] };
      }
    }
    return { fun: funOf(settings), update: updateFun, tip, openTool: setTool, phase };
  })();

  if (!storageReady || !settings || !stats || !funCtx) return <div className="splash"><div className="logo-mark big"><span /></div></div>;

  return (
    <>
      <div className="bg-shapes" aria-hidden>
        <Blob className="blob b1" color="var(--blob-1)" />
        <Blob className="blob b2" color="var(--blob-2)" />
        <Blob className="blob b3" color="var(--blob-3)" />
      </div>
      <FunContext.Provider value={funCtx}>
      {!settings.onboarded ? (
        <Onboarding onDone={reload} />
      ) : (
        <div className="app">
          {storageKind() === 'memory' && (
            <div className="banner warn">
              <span>
                <strong>⚠️ I dati non vengono salvati</strong>
                <span className="block small">
                  Questo browser blocca l'archivio locale (navigazione privata o cookie bloccati). Chiudendo l'app perderai le annotazioni: esporta un backup dal Profilo.
                </span>
              </span>
            </div>
          )}
          {banners.map((b) => (
            <div key={b.key} className="banner">
              <span>
                <strong>{b.title}</strong>
                <span className="block small">{b.body}</span>
              </span>
              <button
                aria-label="Chiudi"
                onClick={() => {
                  markFired(b.key);
                  setBanners(banners.filter((x) => x.key !== b.key));
                }}
              >
                ✕
              </button>
            </div>
          ))}
          <main className={`content slide-${slideDir}`} key={tab} ref={mainRef}>
            {pregnancy ? (
              <>
                {tab === 'home' && (
                  <PregnancyHome
                    pregnancy={pregnancy}
                    onLog={() => setPregLogOpen(true)}
                    onUndo={async () => (await undoPregnancy({ ...settings, pregnancy }, false)) && reload()}
                    onDismissUndo={() => savePregnancy({ ...pregnancy, undoDismissed: true })}
                    onOpenVisits={() => setTab('visits')}
                    name={appearance.name}
                  />
                )}
                {tab === 'visits' && <PregnancyVisits pregnancy={pregnancy} onChange={savePregnancy} />}
                {tab === 'tools' && <PregnancyTools pregnancy={pregnancy} onChange={savePregnancy} />}
              </>
            ) : (
              <>
                {tab === 'home' && (
                  <Home
                    stats={stats}
                    logMap={logMap}
                    insights={insights}
                    onEdit={setEditing}
                    onPregnancy={async () => (await activatePregnancy(settings, stats)) && reload()}
                    appearance={appearance}
                  />
                )}
                {tab === 'calendar' && <CalendarScreen stats={stats} logMap={logMap} onEdit={setEditing} />}
                {tab === 'stats' && <StatsScreen stats={stats} logs={logs} insights={insights} />}
              </>
            )}
            {tab === 'fun' && <FunScreen />}
            {tab === 'settings' && <SettingsScreen settings={settings} stats={stats} onChange={reload} />}
          </main>

          <nav className="tabbar">
            {tabs.map(({ id, label, Icon }) => (
              <button
                key={id}
                className={tab === id ? 'active' : ''}
                onClick={() => {
                  if (id === tab) return;
                  setSlideDir(tabs.findIndex((t) => t.id === id) > tabs.findIndex((t) => t.id === tab) ? 'r' : 'l');
                  setTab(id);
                  window.scrollTo(0, 0);
                }}
                aria-label={label}
              >
                <Icon />
                <span>{label}</span>
              </button>
            ))}
          </nav>

          {tool === 'breathing' && <Breathing onClose={() => setTool(null)} />}
          {tool === 'quiz' && <Quiz onClose={() => setTool(null)} />}
          {tool === 'memory' && <Memory onClose={() => setTool(null)} />}
          {tool === 'bubbles' && <Bubbles onClose={() => setTool(null)} />}
          {tool === 'word' && <WordGame onClose={() => setTool(null)} />}
          {tool === 'merge' && <MergeGame onClose={() => setTool(null)} />}
          {tool === 'puzzle' && <SlidePuzzle onClose={() => setTool(null)} />}
          {tool === 'diff' && <Differences onClose={() => setTool(null)} />}
          {tool === 'snake' && <StarSnake onClose={() => setTool(null)} />}
          {tool === 'horoscope' && <Horoscope onClose={() => setTool(null)} />}

          {pregnancy && pregLogOpen && (
            <PregnancyLogSheet
              date={today()}
              initial={pregnancy.diary[today()]}
              onClose={() => setPregLogOpen(false)}
              groupPrefs={appearance.groupPrefs}
              onSave={async (l) => {
                setPregLogOpen(false);
                celebrate('hearts', 16);
                const diary = { ...pregnancy.diary };
                if (!l.symptoms.length && !l.moods.length && !l.note) delete diary[l.date];
                else diary[l.date] = l;
                await savePregnancy({ ...pregnancy, diary });
              }}
            />
          )}

          {!pregnancy && editing && (
            <DayLogSheet
              date={editing}
              initial={logMap.get(editing)}
              onClose={() => setEditing(null)}
              groupPrefs={appearance.groupPrefs}
              lastMeasures={lastMeasures}
              onSaved={async () => {
                setEditing(null);
                celebrate('hearts', 16);
                await reload();
              }}
            />
          )}
        </div>
      )}
      </FunContext.Provider>
    </>
  );
}
