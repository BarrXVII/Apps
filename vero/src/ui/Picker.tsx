import { useRef, useState } from 'react';

export function FileButton({ onFile, label, primary = true }: { onFile: (f: File) => void; label: string; primary?: boolean }) {
  const ref = useRef<HTMLInputElement>(null);
  return (
    <>
      <button className={primary ? 'btn primary big' : 'btn'} onClick={() => ref.current?.click()}>
        {label}
      </button>
      <input
        ref={ref}
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = '';
          if (f) onFile(f);
        }}
      />
    </>
  );
}

export default function Picker({ onFile, busy, error }: { onFile: (f: File) => void; busy: boolean; error: string | null }) {
  const [over, setOver] = useState(false);
  return (
    <section
      className={`picker ${over ? 'over' : ''}`}
      onDragOver={(e) => {
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setOver(false);
        const f = e.dataTransfer.files?.[0];
        if (f) onFile(f);
      }}
    >
      <div className="hero">
        <h2>Questa foto è vera?</h2>
        <p>
          Scegli un’immagine: Vero cerca il <b>certificato di origine</b>, legge i <b>dati nascosti</b> e ti aiuta a capire se è stata creata o
          ritoccata con l’intelligenza artificiale.
        </p>
      </div>

      {busy ? (
        <div className="busy" role="status">
          <span className="spinner" aria-hidden />
          Sto analizzando la foto…
        </div>
      ) : (
        <FileButton onFile={onFile} label="📷 Scegli una foto" />
      )}
      {error && <p className="error">{error}</p>}

      <p className="privacy">🔒 La foto non lascia il tuo telefono: l’analisi avviene tutta qui e la foto non viene mai caricata su internet.</p>

      <div className="tips">
        <h3>Per un controllo migliore</h3>
        <ul>
          <li>Usa il file <b>originale</b> quando puoi: WhatsApp, Instagram e gli screenshot cancellano gran parte delle informazioni.</li>
          <li>Se l’hai ricevuta in chat, chiedi a chi te l’ha mandata da dove viene.</li>
          <li>Nessun controllo automatico è infallibile: Vero ti dà indizi e prove, la decisione resta tua.</li>
        </ul>
      </div>
    </section>
  );
}
