import { useRef, useState } from 'react';
import { getState, replaceState, setName, storageKind, toast, updateSettings, useStore } from '../lib/store';
import { THEMES } from '../lib/themes';
import { levelOf, levelTitle, unlockedThemes } from '../lib/rewards';
import { SET_BY_ID, SETS } from '../lib/catalog';
import { setProgress } from '../lib/rewards';
import { fmtMoney, LIMIT_NAME, LIMIT_PERIODS } from '../lib/money';
import { askNotifications, waterICS } from '../lib/reminders';
import { saveFile } from '../lib/download';
import { exportBackup, readBackup } from '../lib/transfer';
import { emptyState } from '../lib/types';
import { Snapshots } from '../components/Recover';
import { confirmDialog, Seg, Switch } from '../components/Sheet';
import { IconBack } from '../components/Icons';
import { isArtifact } from '../lib/platform';
import { fmtDay } from '../lib/dates';
import { GoalsSheet } from '../components/Goals';
import { LimitsSheet } from '../components/Limits';
import { PippoBird } from '../components/Pippo';
import { WardrobeSheet } from '../components/Wardrobe';

export default function Settings({ onClose }: { onClose: () => void }) {
  const s = useStore();
  const st = s.core.settings;
  const unlocked = unlockedThemes(s.core);
  const lv = levelOf(s.core.xp);
  const titles = SETS.filter((x) => setProgress(s.core, x.id).complete).map((x) => x.reward.title);
  const [wardrobe, setWardrobe] = useState(false);
  const [limitsOpen, setLimitsOpen] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  const [goalsOpen, setGoalsOpen] = useState(false);

  const importBackup = async (f: File) => {
    const next = await readBackup(f);
    if (!next) return toast('File di backup non valido', '⚠️');
    if (!(await confirmDialog('Sostituire tutti i dati attuali con quelli del backup?', 'Ripristina', true))) return;
    await replaceState(next);
    toast('Backup ripristinato', '✅');
  };

  return (
    <div className="game-screen" role="dialog" aria-modal="true" aria-label="Profilo e impostazioni">
      <div className="row">
        <button className="icon-btn" aria-label="Indietro" onClick={onClose}><IconBack /></button>
        <h2 className="grow">Profilo e impostazioni</h2>
      </div>
      <div className="col" style={{ maxWidth: 560, width: '100%', margin: '0 auto', gap: 14 }}>
        <div className="card grad row">
          <div className="avatar" style={{ background: 'var(--surface-solid)', color: 'var(--text)' }}>{(s.core.name || '✓').slice(0, 1).toUpperCase()}</div>
          <div className="grow">
            <h2>{s.core.name || 'Tu'}</h2>
            <div className="small muted">Livello {lv.level} · {titles.at(-1) ?? levelTitle(lv.level)}</div>
          </div>
        </div>

        <div className="card col">
          <label className="field"><span>Il tuo nome</span><input className="input" defaultValue={s.core.name} maxLength={24} onBlur={(e) => setName(e.target.value)} /></label>
          {titles.length > 0 && <p className="small muted">Titoli guadagnati: {titles.join(', ')}</p>}
        </div>

        <div className="card col">
          <h3>Tema</h3>
          <div className="theme-grid">
            {THEMES.map((t) => {
              const locked = !!t.lockedBy && !unlocked.has(t.id);
              return (
                <button key={t.id} className={`theme-sw ${st.theme === t.id ? 'on' : ''} ${locked ? 'locked' : ''}`} aria-pressed={st.theme === t.id}
                  onClick={() => locked ? toast(`Completa la serie “${SET_BY_ID.get(t.lockedBy!)!.name}” per sbloccarlo`, '🔒') : updateSettings({ theme: t.id })}>
                  <span className="sw" style={{ background: `linear-gradient(135deg, ${t.colors[0]}, ${t.colors[1]})${t.dark ? ', #111' : ''}` }} />
                  {locked && <span className="lock">🔒</span>}
                  {t.name}
                </button>
              );
            })}
            <button className={`theme-sw ${st.theme === 'custom' ? 'on' : ''}`} onClick={() => updateSettings({ theme: 'custom' })}>
              <span className="sw" style={{ background: `linear-gradient(135deg, ${st.custom[0]}, ${st.custom[1]})` }} />
              Su misura
            </button>
          </div>
          {st.theme === 'custom' && (
            <div className="row">
              <input type="color" aria-label="Colore principale" value={st.custom[0]} onChange={(e) => updateSettings({ custom: [e.target.value, st.custom[1]] })} />
              <input type="color" aria-label="Secondo colore" value={st.custom[1]} onChange={(e) => updateSettings({ custom: [st.custom[0], e.target.value] })} />
              <span className="small muted grow">Scegli due colori: l’app ricava tutta la palette, chiara e scura.</span>
            </div>
          )}
          <div className="field">
            <span>Modalità scura</span>
            <Seg value={st.dark} onChange={(v) => updateSettings({ dark: v })} options={[['auto', 'Automatica'], ['off', 'Chiara'], ['on', 'Scura']]} />
          </div>
          <div className="setting"><span>Animazioni e coriandoli</span><Switch label="Animazioni" on={st.anim} onChange={(v) => updateSettings({ anim: v })} /></div>
          <div className="setting"><span>Suoni</span><Switch label="Suoni" on={st.sounds} onChange={(v) => updateSettings({ sounds: v })} /></div>
          <div className="setting"><span>Vibrazione</span><Switch label="Vibrazione" on={st.haptics} onChange={(v) => updateSettings({ haptics: v })} /></div>
        </div>

        <div className="card col">
          <h3>💧 Acqua</h3>
          <label className="field"><span>Obiettivo al giorno: {(st.waterGoal / 1000).toLocaleString('it-IT')} L</span>
            <input type="range" min={1000} max={4000} step={250} value={st.waterGoal} onChange={(e) => updateSettings({ waterGoal: Number(e.target.value) })} />
          </label>
          <div className="field"><span>Bicchiere</span>
            <div className="chips">{[150, 200, 250, 330, 500].map((v) => <button key={v} className={`chip ${st.glassMl === v ? 'on' : ''}`} onClick={() => updateSettings({ glassMl: v })}>{v} ml</button>)}</div>
          </div>
          <div className="setting">
            <span>Promemoria per bere</span>
            <Switch label="Promemoria acqua" on={st.waterReminder.on} onChange={async (v) => {
              updateSettings({ waterReminder: { ...st.waterReminder, on: v } });
              if (v && !isArtifact()) await askNotifications();
            }} />
          </div>
          {st.waterReminder.on && (
            <>
              <div className="field"><span>Ogni</span>
                <div className="chips">{[45, 60, 90, 120, 180].map((m) => <button key={m} className={`chip ${st.waterReminder.everyMin === m ? 'on' : ''}`} onClick={() => updateSettings({ waterReminder: { ...st.waterReminder, everyMin: m } })}>{m < 60 ? `${m} min` : `${m / 60} h`}</button>)}</div>
              </div>
              <div className="grid2">
                <label className="field"><span>Dalle</span><input className="input" type="time" value={st.waterReminder.from} onChange={(e) => e.target.value && updateSettings({ waterReminder: { ...st.waterReminder, from: e.target.value } })} /></label>
                <label className="field"><span>Alle</span><input className="input" type="time" value={st.waterReminder.to} onChange={(e) => e.target.value && updateSettings({ waterReminder: { ...st.waterReminder, to: e.target.value } })} /></label>
              </div>
              <p className="small muted">Con l’app aperta arriva un avviso. Per riceverli anche ad app chiusa, aggiungi i promemoria al calendario del telefono: è il modo più affidabile.</p>
              <button className="btn" onClick={async () => { const ok = await saveFile('spunta-acqua.ics', waterICS(getState()), 'text/calendar'); toast(ok ? 'File calendario salvato: aprilo per aggiungerlo' : 'Non è stato possibile salvare il file', ok ? '📅' : '⚠️'); }}>📅 Aggiungi al calendario (.ics)</button>
            </>
          )}
        </div>

        <button className="card row" style={{ textAlign: 'left' }} onClick={() => setGoalsOpen(true)}>
          <span style={{ fontSize: '1.6rem' }}>🎯</span>
          <span className="grow"><b>Obiettivi del giorno</b><br /><span className="small muted">{s.core.goals.filter((g) => g.on).map((g) => g.emoji + ' ' + g.name).join(' · ') || 'Nessuno attivo'}</span></span>
          <span className="link">Imposta</span>
        </button>
        {goalsOpen && <GoalsSheet onClose={() => setGoalsOpen(false)} />}

        <button className="card row" style={{ textAlign: 'left' }} onClick={() => setLimitsOpen(true)}>
          <span style={{ fontSize: '1.6rem' }}>💶</span>
          <span className="grow"><b>Limiti di spesa</b><br /><span className="small muted">{LIMIT_PERIODS.filter((p) => st.limits[p] > 0).map((p) => `${LIMIT_NAME[p].label} ${fmtMoney(st.limits[p], true)}`).join(' · ') || 'Nessun limite impostato'}</span></span>
          <span className="link">Imposta</span>
        </button>
        {limitsOpen && <LimitsSheet onClose={() => setLimitsOpen(false)} />}

        <div className="card col">
          <div className="row" style={{ gap: 12 }}>
            <PippoBird size={56} wear={s.core.wear.on} />
            <div className="grow col" style={{ gap: 2 }}>
              <h3>Pippo</h3>
              <span className="small muted">La calopsite di Spunta: curiosità, attualità e promemoria.</span>
            </div>
            <Switch on={st.pippo.on} label="Pippo attivo" onChange={(on) => updateSettings({ pippo: { ...st.pippo, on } })} />
          </div>
          {st.pippo.on && (
            <>
              <div className="field"><span>Parla da solo</span>
                <Seg value={String(st.pippo.everyMin) as '30' | '60'} options={[['30', 'Ogni 30 minuti'], ['60', 'Ogni ora']]} onChange={(v) => updateSettings({ pippo: { ...st.pippo, everyMin: Number(v) as 30 | 60 } })} />
              </div>
              <div className="row between">
                <span className="small"><b>Attualità da Wikipedia</b><br /><span className="muted">Di cosa si parla e "accadde oggi". Serve internet.</span></span>
                <Switch on={st.pippo.web} label="Attualità da Wikipedia" onChange={(web) => updateSettings({ pippo: { ...st.pippo, web } })} />
              </div>
              <div className="row between">
                <span className="small"><b>Fischietta</b><br /><span className="muted">Ogni tanto fischia da solo (se i suoni sono attivi).</span></span>
                <Switch on={st.pippo.whistle} label="Pippo fischietta" onChange={(whistle) => updateSettings({ pippo: { ...st.pippo, whistle } })} />
              </div>
              <p className="tiny muted">Pippo parla mentre l'app è aperta. Toccalo quando vuoi per sentire qualcosa di nuovo.</p>
            </>
          )}
          <button className="btn block" onClick={() => setWardrobe(true)}>👒 Guardaroba di Pippo</button>
        </div>
        {wardrobe && <WardrobeSheet onClose={() => setWardrobe(false)} />}

        <div className="card col">
          <div className="row between">
            <span><b>⚡ Oggi in 10 secondi</b><br /><span className="small muted">Alla prima apertura del giorno, un riassunto veloce: cose da fare, scadenze, abbonamenti, limiti, Pippo.</span></span>
            <Switch on={st.brief} label="Oggi in 10 secondi" onChange={(brief) => updateSettings({ brief })} />
          </div>
          <button className="btn block" onClick={() => dispatchEvent(new Event('spunta-brief'))}>Mostralo adesso</button>
        </div>

        <div className="card col">
          <h3>🔒 I tuoi dati</h3>
          <p className="small muted">
            {storageKind() === 'claude' ? 'I dati sono salvati nel tuo spazio privato su claude.ai.' : storageKind() === 'device' ? 'I dati restano solo su questo dispositivo: niente account, niente server.' : 'Attenzione: questo browser non permette di salvare, i dati spariranno alla chiusura.'}
          </p>
          <div className="row wrap">
            <button className="btn" onClick={exportBackup}>💾 Esporta backup</button>
            <button className="btn" onClick={() => file.current?.click()}>📂 Ripristina</button>
            <input ref={file} type="file" accept="application/json,.json" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) importBackup(f); e.target.value = ''; }} />
          </div>
          {s.core.lastExport && <p className="tiny muted">Ultimo backup esportato: {fmtDay(s.core.lastExport)}</p>}
          <Snapshots />
          <button className="btn danger" onClick={async () => {
            if (await confirmDialog('Cancellare tutto? Cose da fare, soldi, acqua e collezione andranno persi.', 'Cancella tutto', true)) {
              await replaceState(emptyState());
              onClose();
            }
          }}>Cancella tutti i dati</button>
        </div>
        <p className="tiny muted" style={{ textAlign: 'center' }}>Spunta · fatto con cura, senza pubblicità</p>
      </div>
    </div>
  );
}
