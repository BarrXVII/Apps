import { useEffect, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { IconClose } from './Icons';

export function Sheet({ title, onClose, children, right }: { title?: ReactNode; onClose: () => void; children: ReactNode; right?: ReactNode }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    addEventListener('keydown', k);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      removeEventListener('keydown', k);
      document.body.style.overflow = prev;
    };
  }, [onClose]);
  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
        <div className="grab" />
        {title !== undefined && (
          <div className="sheet-head">
            <h2>{title}</h2>
            <div className="row">
              {right}
              <button className="icon-btn" aria-label="Chiudi" onClick={onClose}><IconClose /></button>
            </div>
          </div>
        )}
        {children}
      </div>
    </div>
  );
}

/** Finestra di conferma interna (confirm() non funziona dentro claude.ai). */
export function confirmDialog(message: string, confirmLabel = 'Conferma', danger = false): Promise<boolean> {
  return new Promise((resolve) => {
    const host = document.createElement('div');
    document.body.appendChild(host);
    const root = createRoot(host);
    const done = (v: boolean) => {
      root.unmount();
      host.remove();
      resolve(v);
    };
    root.render(
      <div className="sheet-backdrop center-modal" onClick={() => done(false)}>
        <div className="dialog" role="alertdialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
          <p style={{ fontWeight: 600 }}>{message}</p>
          <div className="dialog-actions">
            <button className="btn" onClick={() => done(false)} autoFocus>Annulla</button>
            <button className={`btn ${danger ? 'danger' : 'primary'}`} onClick={() => done(true)}>{confirmLabel}</button>
          </div>
        </div>
      </div>
    );
  });
}

export function Switch({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return <button role="switch" aria-checked={on} aria-label={label} className={`switch ${on ? 'on' : ''}`} onClick={() => onChange(!on)} />;
}

export function Seg<T extends string>({ value, options, onChange }: { value: T; options: [T, string][]; onChange: (v: T) => void }) {
  return (
    <div className="seg" role="tablist">
      {options.map(([v, l]) => (
        <button key={v} role="tab" aria-selected={v === value} className={v === value ? 'on' : ''} onClick={() => onChange(v)}>{l}</button>
      ))}
    </div>
  );
}
