import { useState } from 'react';
import { finishOnboarding, updateSettings, useStore } from '../lib/store';
import { THEMES } from '../lib/themes';
import { confetti, play } from '../lib/feel';
import { ITEMS } from '../lib/catalog';
import { GAMES } from './Games';
import { OnboardingRecover, useSnapshots } from '../components/Recover';
import { betterThan } from '../lib/backup';

export default function Onboarding() {
  const s = useStore();
  const [name, setName] = useState('');
  const [goal, setGoal] = useState(2000);
  const free = THEMES.filter((t) => !t.lockedBy);
  const [list] = useSnapshots();
  const best = list ? betterThan(list, s) : null;
  return (
    <div className="onb">
      <div className="logo">✓</div>
      <div className="col">
        <h1>Ciao! Questa è Spunta.</h1>
        <p className="muted">Le cose di tutti i giorni, trasformate in un gioco. Ogni cosa fatta ti regala una capsula con un collezionabile.</p>
      </div>
      {best && <OnboardingRecover best={best} />}
      <div className="feature-list">
        <div><span>✅</span>Cose da fare</div>
        <div><span>🎯</span>Acqua, passi e obiettivi</div>
        <div><span>💶</span>Entrate e uscite</div>
        <div><span>🎮</span>{GAMES.length} minigiochi</div>
        <div><span>🗃️</span>{ITEMS.length} collezionabili</div>
        <div><span>🎨</span>Temi e colori</div>
      </div>
      <label className="field"><span>Come ti chiami?</span><input className="input" value={name} maxLength={24} placeholder="Il tuo nome" onChange={(e) => setName(e.target.value)} /></label>
      <div className="field">
        <span>Scegli i tuoi colori</span>
        <div className="row wrap">
          {free.map((t) => (
            <button key={t.id} aria-label={t.name} onClick={() => { updateSettings({ theme: t.id }); play('tick'); }}
              style={{ width: 44, height: 44, borderRadius: 16, background: `linear-gradient(135deg, ${t.colors[0]}, ${t.colors[1]})`, outline: s.core.settings.theme === t.id ? '3px solid var(--text)' : 'none', outlineOffset: 2 }} />
          ))}
        </div>
      </div>
      <label className="field"><span>Quanta acqua vuoi bere al giorno? {(goal / 1000).toLocaleString('it-IT')} L</span>
        <input type="range" min={1000} max={4000} step={250} value={goal} onChange={(e) => setGoal(Number(e.target.value))} />
      </label>
      <button className="btn primary block" onClick={() => { finishOnboarding(name, { waterGoal: goal }); play('success'); confetti({ count: 120 }); }}>Iniziamo 🎉</button>
      <p className="tiny muted" style={{ textAlign: 'center' }}>Ti regaliamo una capsula di bronzo per cominciare. I dati restano sul tuo dispositivo.</p>
      {list && !best && <OnboardingRecover best={null} />}
    </div>
  );
}
