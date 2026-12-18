// Recupero dei dati: copie di sicurezza automatiche, backup da file e consigli per non perderli.
import { useCallback, useEffect, useRef, useState } from 'react';
import { betterThan, loadSnapshots, weigh, type Snapshot, type Summary } from '../lib/backup';
import { diffDays, fmtDay, today } from '../lib/dates';
import { replaceState, toast, useStore } from '../lib/store';
import { joinState, splitState } from '../lib/storage';
import { exportBackup, readBackup } from '../lib/transfer';
import { isArtifact } from '../lib/platform';
import { confirmDialog } from './Sheet';
import { confetti, play } from '../lib/feel';
import type { State } from '../lib/types';

export function useSnapshots() {
  const [list, setList] = useState<Snapshot[] | null>(null);
  const refresh = useCallback(() => {
    loadSnapshots().then(setList, () => setList([]));
  }, []);
  useEffect(refresh, [refresh]);
  return [list, refresh] as const;
}

export function summaryText(x: Summary) {
  const parts = [
    `livello ${x.level}`,
    `${x.tasks} ${x.tasks === 1 ? 'cosa da fare' : 'cose da fare'}`,
    `${x.items} collezionabili`,
    `${x.days} ${x.days === 1 ? 'giorno' : 'giorni'} registrati`,
  ];
  if (x.money) parts.push(`${x.money} movimenti`);
  return (x.name ? `${x.name} · ` : '') + parts.join(' · ');
}

const when = (s: Snapshot) => `${fmtDay(s.day)} alle ${new Date(s.savedAt).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' })}`;

async function restore(snap: Snapshot) {
  // Passa dallo stesso percorso del caricamento, così valgono anche gli aggiornamenti dei dati.
  await replaceState(joinState(JSON.parse(JSON.stringify(splitState(snap.state)))));
  play('success');
  confetti({ count: 100 });
  toast('Dati recuperati', '🛟');
}

async function restoreFile(f: File, ask: boolean) {
  const next = await readBackup(f);
  if (!next) return toast('File di backup non valido', '⚠️');
  if (ask && !(await confirmDialog('Sostituire tutti i dati attuali con quelli del backup?', 'Ripristina', true))) return;
  await replaceState(next);
  play('success');
  toast('Backup ripristinato', '✅');
}

/** Pulsante + input nascosto per scegliere un file di backup. */
function FileButton({ label, ask, className = 'btn' }: { label: string; ask: boolean; className?: string }) {
  const ref = useRef<HTMLInputElement>(null);
  return (
    <>
      <button className={className} onClick={() => ref.current?.click()}>{label}</button>
      <input ref={ref} type="file" accept="application/json,.json" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) restoreFile(f, ask); e.target.value = ''; }} />
    </>
  );
}

/** Nella schermata di benvenuto: se esiste una copia dei dati, la propone. */
export function OnboardingRecover({ best }: { best: Snapshot | null }) {
  return (
    <div className="card col recover">
      {best ? (
        <>
          <h3>🛟 Ho trovato i tuoi dati</h3>
          <p className="small">C'è una copia di sicurezza di {when(best)}:</p>
          <p className="small muted">{summaryText(best.summary)}</p>
          <button className="btn primary block" onClick={() => restore(best)}>Recupera i miei dati</button>
        </>
      ) : (
        <>
          <h3>Hai già usato Spunta?</h3>
          <p className="small muted">Se hai un file di backup (Profilo → Esporta backup), puoi ripristinarlo qui.</p>
        </>
      )}
      <FileButton label="📂 Ho un file di backup" ask={false} className={best ? "btn" : "btn block"} />
    </div>
  );
}

/** In "Oggi": se c'è una copia molto più completa dei dati attuali. */
export function RecoverBanner() {
  const s = useStore();
  const [list] = useSnapshots();
  const [hidden, setHidden] = useState(() => localStorage.getItem('spunta-recover-dismissed'));
  const best = list ? betterThan(list, s) : null;
  if (!best || hidden === String(best.savedAt)) return null;
  return (
    <div className="card col recover">
      <h3>🛟 Ho trovato una copia più completa dei tuoi dati</h3>
      <p className="small">Del {when(best)}: {summaryText(best.summary)}.</p>
      <div className="row wrap">
        <button className="btn primary" onClick={async () => {
          if (await confirmDialog('Recuperare la copia? I dati di adesso finiscono tra le copie di sicurezza, quindi puoi tornare indietro.', 'Recupera')) restore(best);
        }}>Recupera</button>
        <button className="btn" onClick={() => { localStorage.setItem('spunta-recover-dismissed', String(best.savedAt)); setHidden(String(best.savedAt)); }}>Non ora</button>
      </div>
    </div>
  );
}

/** Nel Profilo: elenco delle copie automatiche. */
export function Snapshots() {
  const [list, refresh] = useSnapshots();
  if (!list?.length) return <p className="tiny muted">Le copie di sicurezza automatiche compariranno qui.</p>;
  // La copia "più completa" spesso coincide con quella di oggi: mostrala una volta sola.
  const best = list.find((x) => x.best);
  const sorted = [...list]
    .filter((x) => x.best || x.savedAt !== best?.savedAt)
    .sort((a, b) => b.savedAt - a.savedAt);
  return (
    <div className="col snapshots">
      <p className="small"><b>Copie di sicurezza automatiche</b></p>
      <p className="tiny muted">Spunta tiene da sola una copia al giorno degli ultimi giorni, più la più completa di sempre. Restano su questo dispositivo.</p>
      {sorted.map((x) => (
        <div key={`${x.savedAt}-${x.best}`} className="snap">
          <div className="col" style={{ gap: 2, minWidth: 0 }}>
            <span className="small"><b>{when(x)}</b>{x.best && <span className="pill">la più completa</span>}</span>
            <span className="tiny muted">{summaryText(x.summary)}</span>
          </div>
          <button className="btn sm" onClick={async () => {
            if (await confirmDialog(`Tornare ai dati di ${when(x)}? Quelli di adesso finiscono tra le copie, quindi puoi tornare indietro.`, 'Ripristina', true)) {
              await restore(x);
              refresh();
            }
          }}>Ripristina</button>
        </div>
      ))}
    </div>
  );
}

/* ---------- consigli per non perdere i dati ---------- */
const isStandalone = () => window.matchMedia?.('(display-mode: standalone)').matches || (navigator as unknown as { standalone?: boolean }).standalone === true;
const isIOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.userAgent.includes('Macintosh') && navigator.maxTouchPoints > 1);

function dismissedFor(key: string, days: number) {
  const v = localStorage.getItem(key);
  return !!v && diffDays(today(), v) < days;
}

function needsBackup(s: State) {
  return weigh(s) >= 15 && (!s.core.lastExport || diffDays(today(), s.core.lastExport) >= 14);
}

export function SafetyTips() {
  const s = useStore();
  const [, redraw] = useState(0);
  const hide = (key: string) => {
    try {
      localStorage.setItem(key, today());
    } catch {
      /* */
    }
    redraw((x) => x + 1);
  };
  if (isArtifact()) return null;
  const hasData = weigh(s) >= 5;

  if (!isStandalone() && !dismissedFor('spunta-tip-install', 7)) {
    return (
      <div className="card col tip">
        <h3>📲 Installa Spunta sulla schermata Home</h3>
        {isIOS() ? (
          <p className="small">Su iPhone, Safari può cancellare i dati dei siti. Installata è più al sicuro e si apre a tutto schermo. Attenzione: <b>Safari e l'icona sulla Home hanno dati separati</b>.</p>
        ) : (
          <p className="small">Installata è più al sicuro e si apre a tutto schermo. In alcuni browser l'app installata ha dati separati.</p>
        )}
        <ol className="small steps">
          {hasData && <li>Salva prima un backup: <button className="link" onClick={exportBackup}>esporta adesso</button>.</li>}
          <li>{isIOS() ? <>Tocca <b>Condividi</b> e poi <b>«Aggiungi alla schermata Home»</b>.</> : <>Dal menu del browser scegli <b>«Installa app»</b> o <b>«Aggiungi a schermata Home»</b>.</>}</li>
          {hasData && <li>Apri Spunta dall'icona e scegli <b>«Ho un file di backup»</b>.</li>}
          <li>Da lì in poi usala sempre dall'icona.</li>
        </ol>
        <button className="btn sm" onClick={() => hide('spunta-tip-install')}>Ok, più tardi</button>
      </div>
    );
  }
  if (needsBackup(s) && !dismissedFor('spunta-tip-backup', 7)) {
    return (
      <div className="card col tip">
        <h3>💾 Fai una copia dei tuoi dati</h3>
        <p className="small">Spunta salva tutto solo su questo telefono. Un file di backup ti salva se cambi telefono, cancelli i dati del browser o reinstalli l'app.</p>
        <div className="row wrap">
          <button className="btn primary" onClick={exportBackup}>Esporta backup</button>
          <button className="btn" onClick={() => hide('spunta-tip-backup')}>Non ora</button>
        </div>
      </div>
    );
  }
  return null;
}
