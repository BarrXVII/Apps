import { useState } from 'react';
import { FOUNDERS, SECTORS } from '../game/data';
import type { FounderId, SectorId } from '../game/types';

const NAMES = ['Neurone', 'Lampo', 'Sinapsi', 'Bussola', 'Quark', 'Faro', 'Tessera', 'Orbita', 'Grillo', 'Vela', 'Prisma', 'Mosaico', 'Scintilla', 'Radar', 'Fenice', 'Cometa'];
const SUFFIX = ['AI', 'Labs', '.ai', ' Intelligence', '', ' Tech'];
const randomName = () => NAMES[Math.floor(Math.random() * NAMES.length)] + SUFFIX[Math.floor(Math.random() * SUFFIX.length)];

export function Setup({ onStart, onBack }: { onStart: (name: string, sector: SectorId, founder: FounderId) => void; onBack: () => void }) {
  const [name, setName] = useState(randomName);
  const [sector, setSector] = useState<SectorId | null>(null);
  const [founder, setFounder] = useState<FounderId | null>(null);

  return (
    <div className="screen setup">
      <button className="link" onClick={onBack}>
        ← Indietro
      </button>
      <h1>La tua startup</h1>

      <label className="field">
        <span className="label">Come si chiama?</span>
        <div className="row">
          <input value={name} maxLength={24} onChange={(e) => setName(e.target.value)} aria-label="Nome della startup" />
          <button className="icon-btn" onClick={() => setName(randomName())} aria-label="Nome casuale">
            🎲
          </button>
        </div>
      </label>

      <h2 className="label">Cosa costruisci?</h2>
      <div className="choices">
        {Object.values(SECTORS).map((s) => (
          <button key={s.id} className={`pick ${sector === s.id ? 'on' : ''}`} onClick={() => setSector(s.id)} aria-pressed={sector === s.id}>
            <span className="pick-emoji">{s.emoji}</span>
            <span className="pick-body">
              <b>{s.name}</b>
              <span>{s.pitch}</span>
              <span className="tags">
                {s.traits.map((t) => (
                  <i key={t}>{t}</i>
                ))}
              </span>
            </span>
          </button>
        ))}
      </div>

      <h2 className="label">Chi sei?</h2>
      <div className="choices">
        {Object.values(FOUNDERS).map((f) => (
          <button key={f.id} className={`pick ${founder === f.id ? 'on' : ''}`} onClick={() => setFounder(f.id)} aria-pressed={founder === f.id}>
            <span className="pick-emoji">{f.emoji}</span>
            <span className="pick-body">
              <b>{f.name}</b>
              <span>{f.bonus}</span>
            </span>
          </button>
        ))}
      </div>

      <div className="sticky-cta">
        <button className="btn primary" disabled={!sector || !founder || !name.trim()} onClick={() => onStart(name, sector!, founder!)}>
          {!sector ? 'Scegli cosa costruire' : !founder ? 'Scegli chi sei' : 'Apri il garage 🚀'}
        </button>
      </div>
    </div>
  );
}
