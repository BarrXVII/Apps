/** Contenitore a schermo intero per giochi e strumenti. */
export default function Shell({ title, onClose, children, right }: { title: string; onClose: () => void; children: React.ReactNode; right?: React.ReactNode }) {
  return (
    <div className="game-shell" role="dialog" aria-label={title}>
      <header className="game-head">
        <button className="icon-btn" onClick={onClose} aria-label="Chiudi">✕</button>
        <strong className="display">{title}</strong>
        <span className="game-right">{right}</span>
      </header>
      <div className="game-body">{children}</div>
    </div>
  );
}
