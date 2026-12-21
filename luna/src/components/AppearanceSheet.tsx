import { useState } from 'react';
import { THEMES } from '../lib/themes';
import { SYMPTOM_GROUPS, type ChipGroup } from '../lib/options';
import { PREG_SYMPTOMS } from '../lib/pregnancy';
import { appearanceOf, DEFAULT_APPEARANCE, type Appearance, type Settings } from '../lib/types';
import { confirmDialog } from './Confirm';

const QUICK = ['#e86a8a', '#e0533d', '#f08a24', '#d4a017', '#5aa832', '#2f9e8f', '#2b8fd6', '#4f5bd5', '#8a5cf0', '#c14bb5', '#7a4b3a', '#4a4a5a'];

function Seg<T extends string>({ value, options, onChange }: { value: T; options: [T, string][]; onChange: (v: T) => void }) {
  return (
    <div className="seg small">
      {options.map(([v, l]) => (
        <button key={v} className={value === v ? 'on' : ''} onClick={() => onChange(v)}>
          {l}
        </button>
      ))}
    </div>
  );
}

function Toggle({ on, onChange, label, sub }: { on: boolean; onChange: (v: boolean) => void; label: string; sub?: string }) {
  return (
    <label className="toggle-row">
      <span>
        <strong>{label}</strong>
        {sub && <span className="muted block small">{sub}</span>}
      </span>
      <input type="checkbox" role="switch" checked={on} onChange={(e) => onChange(e.target.checked)} />
      <i className="switch" />
    </label>
  );
}

/** Aspetto e personalizzazione: ogni modifica si applica e si salva subito. */
export default function AppearanceSheet({ settings, onSave, onClose }: { settings: Settings; onSave: (a: Appearance) => void; onClose: () => void }) {
  const [a, setA] = useState<Appearance>(() => appearanceOf(settings));
  const pregnant = !!settings.pregnancy;
  const set = (patch: Partial<Appearance>) => {
    const next = { ...a, ...patch };
    setA(next);
    onSave(next);
  };
  const groups: ChipGroup[] = pregnant ? PREG_SYMPTOMS : SYMPTOM_GROUPS;
  const prefOf = (g: ChipGroup) => a.groupPrefs[g.id] ?? (g.open ? 'open' : 'closed');

  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Aspetto e personalizzazione">
        <div className="sheet-handle" />
        <header className="sheet-head">
          <span style={{ width: 60 }} />
          <strong>Aspetto</strong>
          <button className="btn link strong" onClick={onClose}>Fine</button>
        </header>

        <section>
          <h3>🎨 Tema</h3>
          {pregnant && <p className="small muted">In gravidanza Luna resta lavanda e azzurro. Il tema scelto torna quando esci dalla modalità; il tema scuro vale anche ora.</p>}
          <div className="theme-grid">
            {THEMES.map((t) => (
              <button key={t.id} className={`theme-opt ${a.theme === t.id ? 'on' : ''}`} onClick={() => set({ theme: t.id })}>
                <span className="swatch">
                  {t.swatch.map((c) => (
                    <i key={c} style={{ background: c }} />
                  ))}
                </span>
                {t.name}
              </button>
            ))}
          </div>
          <button className={`theme-opt ${a.theme === 'custom' ? 'on' : ''}`} style={{ width: '100%', flexDirection: 'row', justifyContent: 'center' }} onClick={() => set({ theme: 'custom' })}>
            <span className="swatch custom" style={{ width: 28, height: 28 }} />
            Colore a scelta
          </button>
          {a.theme === 'custom' && (
            <>
              <div className="quick-colors">
                {QUICK.map((c) => (
                  <button key={c} className={a.customColor.toLowerCase() === c ? 'on' : ''} style={{ background: c }} aria-label={`Colore ${c}`} onClick={() => set({ customColor: c })} />
                ))}
              </div>
              <label className="color-row">
                <span>Oppure scegli qualsiasi colore</span>
                <input type="color" value={a.customColor} onChange={(e) => set({ customColor: e.target.value })} />
              </label>
            </>
          )}
          <div className="set-block">
            <span>🌙 Tema scuro</span>
            <Seg value={a.dark} options={[['off', 'Chiaro'], ['on', 'Scuro'], ['auto', 'Come il telefono']]} onChange={(dark) => set({ dark })} />
          </div>
        </section>

        <section>
          <h3>✨ Personalizza</h3>
          <div className="set-row">
            <span>Il tuo nome</span>
            <input className="name-input" value={a.name} maxLength={24} placeholder="per il saluto" onChange={(e) => set({ name: e.target.value })} />
          </div>
          <div className="set-block">
            <span>Dimensione del testo</span>
            <Seg value={a.textSize} options={[['normal', 'Normale'], ['large', 'Grande'], ['xl', 'Molto grande']]} onChange={(textSize) => set({ textSize })} />
          </div>
          <div className="set-block">
            <span>Forme</span>
            <Seg value={a.corners} options={[['round', 'Tonde'], ['soft', 'Morbide'], ['square', 'Squadrate']]} onChange={(corners) => set({ corners })} />
          </div>
          <Toggle on={a.decorations} onChange={(decorations) => set({ decorations })} label="Forme decorative" sub="Le bolle colorate sullo sfondo e nei riquadri" />
          <Toggle on={a.animations} onChange={(animations) => set({ animations })} label="Animazioni" sub="Spegnile tutte se preferisci un'app più ferma" />
          {a.animations && (
            <div className="sub-toggles">
              <Toggle on={a.motion.buttons} onChange={(v) => set({ motion: { ...a.motion, buttons: v } })} label="Pulsanti vivi" sub="Rimbalzo e onda di colore al tocco" />
              <Toggle on={a.motion.haptics} onChange={(v) => set({ motion: { ...a.motion, haptics: v } })} label="Vibrazione al tocco" sub="Solo sui telefoni che la supportano (non su iPhone)" />
              <Toggle on={a.motion.reveal} onChange={(v) => set({ motion: { ...a.motion, reveal: v } })} label="Comparsa allo scorrimento" sub="Le card entrano mentre scorri" />
              <Toggle on={a.motion.celebrate} onChange={(v) => set({ motion: { ...a.motion, celebrate: v } })} label="Festeggiamenti" sub="Coriandoli, cuori e stelline quando salvi o vinci" />
              <Toggle on={a.motion.transitions} onChange={(v) => set({ motion: { ...a.motion, transitions: v } })} label="Transizioni" sub="Schermate che scivolano e anello che si riempie" />
            </div>
          )}
        </section>

        <section>
          <h3>🏠 Home del ciclo</h3>
          <Toggle on={a.showFertile} onChange={(showFertile) => set({ showFertile })} label="Mostra finestra fertile e ovulazione" sub="Spegnendola sparisce da anello, calendario e home" />
          <Toggle on={a.tiles.next} onChange={(v) => set({ tiles: { ...a.tiles, next: v } })} label="Riquadro: prossimo ciclo" />
          {a.showFertile && <Toggle on={a.tiles.fertile} onChange={(v) => set({ tiles: { ...a.tiles, fertile: v } })} label="Riquadro: finestra fertile" />}
          <Toggle on={a.tiles.confidence} onChange={(v) => set({ tiles: { ...a.tiles, confidence: v } })} label="Riquadro: affidabilità" />
          <Toggle on={a.tiles.average} onChange={(v) => set({ tiles: { ...a.tiles, average: v } })} label="Riquadro: ciclo medio" />
        </section>

        <section>
          <h3>📝 Annotazioni {pregnant ? 'della gravidanza' : ''}</h3>
          <p className="small muted">Scegli quali gruppi trovi già aperti e nascondi quelli che non usi. Le voci nascoste si trovano comunque con la ricerca.</p>
          {groups.map((g) => (
            <div key={g.id} className="group-pref">
              <span>
                {g.emoji} {g.title}
              </span>
              <Seg
                value={prefOf(g)}
                options={[['open', 'Aperto'], ['closed', 'Chiuso'], ['hidden', 'Nascosto']]}
                onChange={(v) => set({ groupPrefs: { ...a.groupPrefs, [g.id]: v } })}
              />
            </div>
          ))}
        </section>

        <button
          className="btn"
          onClick={async () => {
            if (await confirmDialog("Ripristinare l'aspetto originale di Luna? Il nome resta.", 'Ripristina')) set({ ...DEFAULT_APPEARANCE, name: a.name });
          }}
        >
          ↺ Ripristina aspetto originale
        </button>
      </div>
    </div>
  );
}
