import { useCallback, useEffect, useState } from 'react';
import { analyze, type Analysis } from './lib/analyze';
import Picker from './ui/Picker';
import Report from './ui/Report';
import Clean from './ui/Clean';
import Guide from './ui/Guide';

type Tab = 'check' | 'clean' | 'guide';

const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: 'check', label: 'Controlla', icon: '🔍' },
  { id: 'clean', label: 'Pulisci', icon: '🧽' },
  { id: 'guide', label: 'Guida', icon: '📖' },
];

export default function App() {
  const [tab, setTab] = useState<Tab>('check');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<Analysis | null>(null);

  const run = useCallback(async (file: File) => {
    if (!file.type.startsWith('image/') && !/\.(jpe?g|png|webp|heic|heif|avif|gif)$/i.test(file.name)) {
      setError('Per ora Vero controlla solo immagini (JPG, PNG, WebP, HEIC, AVIF).');
      return;
    }
    setTab('check');
    setError(null);
    setBusy(true);
    try {
      const r = await analyze(file);
      setResult((old) => {
        if (old) URL.revokeObjectURL(old.url);
        return r;
      });
      window.scrollTo({ top: 0 });
    } catch (e) {
      setError('Non sono riuscito a leggere il file. ' + (e instanceof Error ? e.message : ''));
    } finally {
      setBusy(false);
    }
  }, []);

  // Incolla un'immagine (Ctrl+V / Cmd+V) da qualsiasi punto.
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const f = [...(e.clipboardData?.files ?? [])].find((x) => x.type.startsWith('image/'));
      if (f) run(f);
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, [run]);

  return (
    <div className="app">
      <header className="top">
        <div className="brand">
          <span className="logo" aria-hidden>
            V<span>?</span>
          </span>
          <div>
            <h1>Vero?</h1>
            <p>Controlla le foto prima di crederci</p>
          </div>
        </div>
      </header>

      <main>
        {tab === 'check' && (
          <>
            {result && !busy ? (
              <Report a={result} onNew={() => setResult(null)} onPick={run} />
            ) : (
              <Picker onFile={run} busy={busy} error={error} />
            )}
          </>
        )}
        {tab === 'clean' && <Clean />}
        {tab === 'guide' && <Guide />}
      </main>

      <nav className="tabs" aria-label="Sezioni">
        {TABS.map((t) => (
          <button key={t.id} className={tab === t.id ? 'on' : ''} onClick={() => setTab(t.id)} aria-current={tab === t.id ? 'page' : undefined}>
            <span aria-hidden>{t.icon}</span>
            {t.label}
          </button>
        ))}
      </nav>
    </div>
  );
}
