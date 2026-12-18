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
import type { ISODate } from './lib/dates';

type Tab = 'home' | 'calendar' | 'stats' | 'settings';

const TABS: { id: Tab; label: string; Icon: () => React.ReactElement }[] = [
  { id: 'home', label: 'Oggi', Icon: IconToday },
  { id: 'calendar', label: 'Calendario', Icon: IconCalendar },
  { id: 'stats', label: 'Analisi', Icon: IconStats },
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

  const stats = useMemo(() => (settings ? cycleStats(logs, settings) : null), [logs, settings]);
  const logMap = useMemo(() => new Map(logs.map((l) => [l.date, l])), [logs]);
  const insights = useMemo(() => (stats ? findInsights(logs, stats) : []), [logs, stats]);

  // Controlla i promemoria all'apertura, al ritorno sull'app e ogni minuto.
  useEffect(() => {
    if (!settings?.onboarded || !stats) return;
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

  if (!storageReady || !settings || !stats) return <div className="splash"><div className="logo-mark big"><span /></div></div>;

  return (
    <>
      <div className="bg-shapes" aria-hidden>
        <Blob className="blob b1" color="var(--blob-1)" />
        <Blob className="blob b2" color="var(--blob-2)" />
        <Blob className="blob b3" color="var(--blob-3)" />
      </div>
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
          <main className="content" key={tab}>
            {tab === 'home' && <Home stats={stats} logMap={logMap} insights={insights} onEdit={setEditing} />}
            {tab === 'calendar' && <CalendarScreen stats={stats} logMap={logMap} onEdit={setEditing} />}
            {tab === 'stats' && <StatsScreen stats={stats} logs={logs} insights={insights} />}
            {tab === 'settings' && <SettingsScreen settings={settings} stats={stats} onChange={reload} />}
          </main>

          <nav className="tabbar">
            {TABS.map(({ id, label, Icon }) => (
              <button key={id} className={tab === id ? 'active' : ''} onClick={() => setTab(id)} aria-label={label}>
                <Icon />
                <span>{label}</span>
              </button>
            ))}
          </nav>

          {editing && (
            <DayLogSheet
              date={editing}
              initial={logMap.get(editing)}
              onClose={() => setEditing(null)}
              onSaved={async () => {
                setEditing(null);
                await reload();
              }}
            />
          )}
        </div>
      )}
    </>
  );
}
