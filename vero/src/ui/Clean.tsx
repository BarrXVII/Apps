import { useEffect, useState } from 'react';
import { cleanImage, type Cleaned } from '../lib/clean';
import { readMeta, type MetaResult } from '../lib/meta';
import { hasC2paMarker } from '../lib/c2pa';
import { FileButton } from './Picker';

interface Before {
  file: File;
  meta: MetaResult;
  c2pa: boolean;
}

export default function Clean() {
  const [before, setBefore] = useState<Before | null>(null);
  const [out, setOut] = useState<Cleaned | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => () => {
    if (out) URL.revokeObjectURL(out.url);
  }, [out]);

  async function pick(file: File) {
    setErr(null);
    setOut(null);
    setBusy(true);
    try {
      const bytes = new Uint8Array(await file.arrayBuffer());
      const meta = await readMeta(bytes, file.name);
      setBefore({ file, meta, c2pa: hasC2paMarker(bytes) });
      setOut(await cleanImage(file));
    } catch {
      setErr('Questo browser non riesce ad aprire il formato della foto. Prova con un JPG o un PNG.');
    } finally {
      setBusy(false);
    }
  }

  async function share() {
    if (!out) return;
    const f = new File([out.blob], out.name, { type: out.blob.type });
    try {
      await navigator.share({ files: [f] });
    } catch {
      /* annullato */
    }
  }

  const found: string[] = [];
  if (before) {
    const m = before.meta;
    if (m.gps) found.push('📍 la posizione GPS');
    if (m.camera) found.push(`📱 il modello del telefono (${m.camera})`);
    if (m.takenAt) found.push('🕒 data e ora dello scatto');
    if (m.software) found.push('🛠️ i programmi usati');
    if (m.prompt) found.push('🤖 il testo usato per generarla');
    if (before.c2pa) found.push('🏷️ il certificato di origine (Content Credentials)');
    if (found.length === 0 && m.raw.length > 0) found.push(`${m.raw.length} campi tecnici`);
  }
  const canShare = out && typeof navigator.canShare === 'function' && navigator.canShare({ files: [new File([out.blob], out.name, { type: out.blob.type })] });

  return (
    <section className="clean">
      <div className="hero">
        <h2>Pulisci una foto</h2>
        <p>
          Prima di pubblicare o mandare una foto, togli i dati nascosti: <b>posizione</b>, modello del telefono, data e ora. Vero crea una copia nuova che contiene solo
          l’immagine.
        </p>
      </div>

      {busy ? (
        <div className="busy" role="status">
          <span className="spinner" aria-hidden />
          Pulisco…
        </div>
      ) : (
        <FileButton onFile={pick} label={before ? '📷 Pulisci un’altra foto' : '📷 Scegli una foto'} primary={!before} />
      )}
      {err && <p className="error">{err}</p>}

      {before && out && (
        <div className="card cleaned">
          <img src={out.url} alt="Foto pulita" />
          <h3>{found.length ? 'Tolti dalla copia:' : 'La foto non aveva dati nascosti importanti.'}</h3>
          {found.length > 0 && (
            <ul className="plain">
              {found.map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ul>
          )}
          <div className="actions">
            {canShare && (
              <button className="btn primary" onClick={share}>
                📤 Condividi la copia pulita
              </button>
            )}
            <a className={canShare ? 'btn' : 'btn primary'} href={out.url} download={out.name}>
              ⬇️ Salva la copia pulita
            </a>
          </div>
          <p className="muted small">
            La copia è leggermente ricompressa. Se togli il certificato di origine, la foto non potrà più dimostrare da dove viene: per le foto da usare come prova, conserva
            sempre anche l’originale.
          </p>
        </div>
      )}

      <p className="privacy">🔒 Tutto avviene sul telefono. Nessun file viene caricato.</p>
      <div className="tips">
        <h3>Lo sapevi?</h3>
        <ul>
          <li>Su iPhone, quando condividi dalla app Foto, tocca <b>Opzioni</b> in alto e spegni <b>Posizione</b>.</li>
          <li>WhatsApp toglie la posizione dalle foto normali, ma non se le mandi come <b>documento</b>.</li>
          <li>La posizione si può dedurre anche da ciò che si vede: targhe, insegne, il panorama dalla finestra.</li>
        </ul>
      </div>
    </section>
  );
}
