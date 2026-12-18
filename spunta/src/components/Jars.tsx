// Più salvadanai: scegli dove mettere i soldi e creane di nuovi.
import { useState } from 'react';
import { deleteJar, MAIN_JAR, saveJar, useStore } from '../lib/store';
import { fmtMoney, parseAmount } from '../lib/money';
import { play } from '../lib/feel';
import type { Jar } from '../lib/types';
import { confirmDialog, Sheet } from './Sheet';

export const JAR_EMOJIS = ['🐷', '✈️', '🏖️', '📱', '💻', '🎮', '🚗', '🏠', '🎁', '💍', '🎓', '👟', '🐶', '🎸', '🛋️', '🆘'];
export const JAR_COLORS: [string, string][] = [
  ['#7c5cff', '#ff6fb1'], ['#00b4d8', '#0077b6'], ['#2ec4b6', '#06d6a0'], ['#ff9f1c', '#ff5d8f'], ['#f72585', '#7209b7'], ['#ffd166', '#ef476f'], ['#495057', '#212529'], ['#80ed99', '#38a3a5'],
];

/** Riga di scelta del salvadanaio. */
export function JarPicker({ value, onChange }: { value: string; onChange: (id: string) => void }) {
  const s = useStore();
  const [edit, setEdit] = useState<Jar | 'new' | null>(null);
  const jars = s.core.jars ?? [];
  const cur = jars.find((j) => j.id === value);
  return (
    <>
      <div className="chips scroll jar-chips">
        <button className={`chip ${value === MAIN_JAR ? 'on' : ''}`} onClick={() => onChange(MAIN_JAR)}>🐷 Salvadanaio · {fmtMoney(s.core.savings.balance, true)}</button>
        {jars.map((j) => (
          <button key={j.id} className={`chip ${value === j.id ? 'on' : ''}`} onClick={() => onChange(j.id)} style={value === j.id ? { background: `linear-gradient(135deg, ${j.colors[0]}, ${j.colors[1]})`, color: '#fff', borderColor: 'transparent' } : undefined}>
            {j.emoji} {j.name} · {fmtMoney(j.balance, true)}
          </button>
        ))}
        <button className="chip" onClick={() => setEdit('new')}>＋ Nuovo salvadanaio</button>
      </div>
      {cur && <button className="link small" onClick={() => setEdit(cur)}>✏️ Modifica «{cur.name}»</button>}
      {edit && <JarSheet j={edit === 'new' ? undefined : edit} onClose={() => setEdit(null)} onSaved={(id) => { onChange(id); setEdit(null); }} onDeleted={() => { onChange(MAIN_JAR); setEdit(null); }} />}
    </>
  );
}

export function JarSheet({ j, onClose, onSaved, onDeleted, preset }: { j?: Jar; onClose: () => void; onSaved: (id: string) => void; onDeleted?: () => void; preset?: { name: string; emoji?: string; amount?: number } }) {
  const [name, setName] = useState(j?.name ?? preset?.name ?? '');
  const [emoji, setEmoji] = useState(j?.emoji ?? preset?.emoji ?? '✈️');
  const [colors, setColors] = useState<[string, string]>(j?.colors ?? JAR_COLORS[1]);
  const [goal, setGoal] = useState(j?.goal ? String(j.goal.amount / 100).replace('.', ',') : preset?.amount ? String(preset.amount / 100).replace('.', ',') : '');
  const cents = parseAmount(goal);
  const save = () => {
    if (!name.trim()) return;
    const saved = saveJar({ id: j?.id, name: name.trim(), emoji, colors, goal: cents ? { name: name.trim(), amount: cents, reached: j?.goal?.amount === cents ? j.goal.reached : undefined } : undefined });
    play('success');
    onSaved(saved.id);
  };
  return (
    <Sheet title={j ? 'Modifica salvadanaio' : 'Nuovo salvadanaio'} onClose={onClose}>
      <div className="save-card jar-preview" style={{ background: `linear-gradient(135deg, ${colors[0]}, ${colors[1]})` }}>
        <span className="sc-kind">{emoji} {name || 'Nuovo salvadanaio'}</span>
        <div className="sc-balance num">{fmtMoney(j?.balance ?? 0)}</div>
        {cents ? <span className="sc-sub">🎯 Obiettivo {fmtMoney(cents)}</span> : null}
      </div>
      <label className="field"><span>Per cosa risparmi?</span><input className="input" value={name} maxLength={30} placeholder="Es. Vacanza, Telefono nuovo, Emergenze" onChange={(e) => setName(e.target.value)} /></label>
      <div className="field"><span>Icona</span><div className="emoji-grid">{JAR_EMOJIS.map((e) => <button key={e} className={emoji === e ? 'on' : ''} onClick={() => setEmoji(e)}>{e}</button>)}</div></div>
      <div className="field">
        <span>Colori della carta</span>
        <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
          {JAR_COLORS.map((c) => <button key={c.join()} className={`swatch ${colors.join() === c.join() ? 'on' : ''}`} aria-label="Colori" style={{ background: `linear-gradient(135deg, ${c[0]}, ${c[1]})` }} onClick={() => setColors(c)} />)}
        </div>
      </div>
      <label className="field"><span>Obiettivo (facoltativo)</span>
        <div className="input-euro"><input className="input num" inputMode="decimal" placeholder="Es. 800" value={goal} onChange={(e) => setGoal(e.target.value)} /><span>€</span></div>
      </label>
      <button className="btn primary block" disabled={!name.trim()} onClick={save}>{j ? 'Salva' : 'Crea il salvadanaio'}</button>
      {j && onDeleted && (
        <button className="btn danger block" onClick={async () => {
          if (await confirmDialog(`Eliminare «${j.name}»?${j.balance ? ` I ${fmtMoney(j.balance)} dentro tornano nel salvadanaio principale.` : ''}`, 'Elimina', true)) { deleteJar(j.id); onDeleted(); }
        }}>Elimina il salvadanaio</button>
      )}
    </Sheet>
  );
}
