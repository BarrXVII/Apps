import { useMemo, useState } from 'react';
import type { ChipGroup } from '../lib/options';

const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

/** Catalogo di annotazioni: ricerca, gruppi apribili e conteggio delle voci scelte. */
export default function ChipCatalog({
  groups: allGroups,
  selected,
  onToggle,
  prefs = {},
}: {
  groups: ChipGroup[];
  selected: Set<string>;
  onToggle: (id: string) => void;
  /** Preferenze dal Profilo: gruppi aperti di default o nascosti (restano cercabili). */
  prefs?: Record<string, 'open' | 'closed' | 'hidden'>;
}) {
  const groups = allGroups.filter((g) => prefs[g.id] !== 'hidden' || g.items.some((i) => selected.has(i.id)));
  const hiddenCount = allGroups.length - groups.length;
  const [q, setQ] = useState('');
  const [open, setOpen] = useState<Set<string>>(
    () => new Set(groups.filter((g) => (prefs[g.id] ? prefs[g.id] === 'open' : g.open) || g.items.some((i) => selected.has(i.id))).map((g) => g.id))
  );
  const total = allGroups.reduce((n, g) => n + g.items.length, 0);
  const results = useMemo(() => {
    const k = norm(q.trim());
    if (!k) return null;
    return allGroups.flatMap((g) => g.items.filter((i) => norm(i.label).includes(k) || norm(g.title).includes(k)).map((i) => ({ ...i, group: g.title })));
  }, [q, allGroups]);

  const chip = (i: { id: string; label: string; emoji: string; alert?: boolean }, extra?: string) => (
    <button key={i.id} className={`chip ${selected.has(i.id) ? 'on' : ''} ${i.alert ? 'alert' : ''}`} onClick={() => onToggle(i.id)} title={extra}>
      {i.emoji} {i.label}
    </button>
  );

  return (
    <div className="catalog">
      <div className="catalog-search">
        <span aria-hidden>🔍</span>
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={`Cerca tra ${total} voci…`} aria-label="Cerca un'annotazione" />
        {q && <button className="btn link" onClick={() => setQ('')} aria-label="Cancella ricerca">✕</button>}
      </div>

      {results ? (
        <section>
          {results.length ? <div className="chips">{results.map((r) => chip(r, r.group))}</div> : <p className="muted small">Nessuna voce trovata. Puoi scriverla nelle note.</p>}
        </section>
      ) : (
        groups.map((g) => {
          const isOpen = open.has(g.id);
          const n = g.items.filter((i) => selected.has(i.id)).length;
          return (
            <section key={g.id} className={`cat-group ${isOpen ? 'open' : ''}`}>
              <button
                className="cat-head"
                aria-expanded={isOpen}
                onClick={() => {
                  const next = new Set(open);
                  if (isOpen) next.delete(g.id);
                  else next.add(g.id);
                  setOpen(next);
                }}
              >
                <span className="cat-emoji" aria-hidden>{g.emoji}</span>
                <h3>{g.title}</h3>
                {n > 0 && <span className="cat-count">{n}</span>}
                <span className="cat-arrow" aria-hidden>⌄</span>
              </button>
              {isOpen ? (
                <div className="chips">{g.items.map((i) => chip(i))}</div>
              ) : (
                n > 0 && <div className="chips">{g.items.filter((i) => selected.has(i.id)).map((i) => chip(i))}</div>
              )}
            </section>
          );
        })
      )}
      {!results && hiddenCount > 0 && (
        <p className="muted small center">{hiddenCount} {hiddenCount === 1 ? 'gruppo nascosto' : 'gruppi nascosti'} dal Profilo: le voci si trovano comunque con la ricerca.</p>
      )}
    </div>
  );
}
