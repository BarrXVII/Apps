import { createRoot } from 'react-dom/client';

/** Finestra di conferma interna (confirm() è bloccato dentro claude.ai). */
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
          <p>{message}</p>
          <div className="dialog-actions">
            <button className="btn" onClick={() => done(false)} autoFocus>Annulla</button>
            <button className={`btn ${danger ? 'danger-solid' : 'primary'}`} onClick={() => done(true)}>{confirmLabel}</button>
          </div>
        </div>
      </div>
    );
  });
}
