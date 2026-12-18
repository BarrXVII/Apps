import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { today, type ISODate } from '../lib/dates';

/** Mostra una finestra fuori dall'albero React e risolve con il valore scelto. */
export function openDialog<T>(render: (done: (v: T) => void) => React.ReactNode, dismissValue: T): Promise<T> {
  return new Promise((resolve) => {
    const host = document.createElement('div');
    document.body.appendChild(host);
    const root = createRoot(host);
    const done = (v: T) => {
      root.unmount();
      host.remove();
      resolve(v);
    };
    root.render(
      <div className="sheet-backdrop center-modal" onClick={() => done(dismissValue)}>
        <div className="dialog" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
          {render(done)}
        </div>
      </div>
    );
  });
}

/** Messaggio con un solo pulsante. */
export function messageDialog(title: string, body: React.ReactNode, button = 'Ok') {
  return openDialog<void>(
    (done) => (
      <>
        <h3 className="dialog-title display">{title}</h3>
        <div className="dialog-body">{body}</div>
        <button className="btn primary" onClick={() => done()} autoFocus>{button}</button>
      </>
    ),
    undefined
  );
}

function DatePrompt(props: { title: string; body?: React.ReactNode; label: string; confirm: string; initial: ISODate; max?: ISODate; done: (v: ISODate | null) => void }) {
  const [v, setV] = useState(props.initial);
  return (
    <>
      <h3 className="dialog-title display">{props.title}</h3>
      {props.body && <div className="dialog-body">{props.body}</div>}
      <label className="field">
        <span>{props.label}</span>
        <input type="date" className="date-input" value={v} max={props.max} onChange={(e) => setV(e.target.value)} />
      </label>
      <div className="dialog-actions">
        <button className="btn" onClick={() => props.done(null)}>Annulla</button>
        <button className="btn primary" disabled={!v} onClick={() => props.done(v)}>{props.confirm}</button>
      </div>
    </>
  );
}

export function dateDialog(opts: { title: string; body?: React.ReactNode; label: string; confirm: string; initial?: ISODate; max?: ISODate }) {
  return openDialog<ISODate | null>(
    (done) => <DatePrompt {...opts} initial={opts.initial ?? today()} done={done} />,
    null
  );
}
