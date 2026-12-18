// Lettura delle Content Credentials (C2PA) con l'SDK ufficiale, tutto nel browser.
// L'SDK pesa parecchio (WebAssembly), quindi si carica solo quando serve.
import { describeSource, type SourceKind } from './sources';

export interface C2paAction {
  label: string;
  code: string;
  software?: string;
  source?: SourceKind;
}

export interface C2paResult {
  found: boolean;
  /** Le credenziali ci sono ma non si riescono a leggere. */
  unreadable?: boolean;
  error?: string;
  title?: string;
  generator?: string;
  signer?: string;
  signerOrg?: string;
  signedAt?: string;
  actions: C2paAction[];
  sources: SourceKind[];
  /** La foto è stata cambiata dopo la firma. */
  tampered: boolean;
  tamperCodes: string[];
  /** Il firmatario è nell'elenco ufficiale dei certificati C2PA. */
  trusted: boolean;
  trustChecked: boolean;
  ingredients: { title: string; relationship: string; sources: SourceKind[] }[];
}

const ACTIONS: Record<string, string> = {
  'c2pa.created': 'Creata',
  'c2pa.opened': 'Aperta da un file esistente',
  'c2pa.edited': 'Modificata',
  'c2pa.edited.metadata': 'Metadati modificati',
  'c2pa.color_adjustments': 'Colori regolati',
  'c2pa.cropped': 'Ritagliata',
  'c2pa.resized': 'Ridimensionata',
  'c2pa.filtered': 'Filtri applicati',
  'c2pa.placed': 'Inserito un altro elemento',
  'c2pa.removed': 'Rimosso un elemento',
  'c2pa.converted': 'Convertita in un altro formato',
  'c2pa.drawing': 'Disegno a mano',
  'c2pa.orientation': 'Ruotata',
  'c2pa.published': 'Pubblicata',
  'c2pa.transcoded': 'Ricodificata',
  'c2pa.repackaged': 'Reimpacchettata',
  'c2pa.watermarked': 'Aggiunta una filigrana',
  'c2pa.redacted': 'Parti oscurate',
  'c2pa.unknown': 'Modifica non specificata',
};

/** Errori che non riguardano l'integrità della foto ma solo la fiducia nel certificato. */
const TRUST_ONLY = /^signingCredential\.(untrusted|ocsp|notRevoked)|^timeStamp\.|^signingCredential\.expired/;

type Json = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any

let sdk: Promise<{ c2pa: any; mod: any }> | null = null; // eslint-disable-line @typescript-eslint/no-explicit-any

async function load() {
  if (!sdk) {
    sdk = (async () => {
      const mod = await import('@contentauth/c2pa-web');
      const wasmSrc = (await import('@contentauth/c2pa-web/resources/c2pa.wasm?url')).default;
      const c2pa = await mod.createC2pa({ wasmSrc });
      return { c2pa, mod };
    })();
    sdk.catch(() => (sdk = null));
  }
  return sdk;
}

/** Cerca in modo rapido la firma C2PA nei byte del file (anche se l'SDK fallisce). */
export function hasC2paMarker(bytes: Uint8Array) {
  const needle = [0x63, 0x32, 0x70, 0x61]; // "c2pa"
  const jumb = [0x6a, 0x75, 0x6d, 0x62]; // "jumb"
  let a = false;
  let b = false;
  for (let i = 0; i < bytes.length - 4 && !(a && b); i++) {
    if (!a && bytes[i] === needle[0] && bytes[i + 1] === needle[1] && bytes[i + 2] === needle[2] && bytes[i + 3] === needle[3]) a = true;
    if (!b && bytes[i] === jumb[0] && bytes[i + 1] === jumb[1] && bytes[i + 2] === jumb[2] && bytes[i + 3] === jumb[3]) b = true;
  }
  return a && b;
}

function sourcesOf(m: Json | undefined): SourceKind[] {
  const out: SourceKind[] = [];
  for (const a of m?.assertions ?? []) {
    if (!String(a.label).startsWith('c2pa.actions')) continue;
    for (const act of a.data?.actions ?? []) {
      const k = describeSource(act.digitalSourceType);
      if (k && !out.includes(k)) out.push(k);
    }
  }
  return out;
}

export function summarize(store: Json): C2paResult {
  const active: Json | undefined = store.manifests?.[store.active_manifest];
  const failures: Json[] = [
    ...(store.validation_results?.activeManifest?.failure ?? []),
    ...(store.validation_status ?? []).filter((v: Json) => !String(v.code).endsWith('.match') && !String(v.code).endsWith('.validated')),
  ];
  const tamperCodes = [...new Set(failures.map((f) => String(f.code)).filter((c) => !TRUST_ONLY.test(c)))];

  const actions: C2paAction[] = [];
  for (const a of active?.assertions ?? []) {
    if (!String(a.label).startsWith('c2pa.actions')) continue;
    for (const act of a.data?.actions ?? []) {
      const code = String(act.action);
      actions.push({
        code,
        label: ACTIONS[code] ?? code.replace(/^c2pa\./, '').replace(/_/g, ' '),
        software: act.softwareAgent?.name ?? (typeof act.softwareAgent === 'string' ? act.softwareAgent : undefined),
        source: describeSource(act.digitalSourceType) ?? undefined,
      });
    }
  }

  const ingredients = (active?.ingredients ?? []).map((ing: Json) => ({
    title: String(ing.title ?? 'senza nome'),
    relationship: ing.relationship === 'parentOf' ? 'Immagine di partenza' : ing.relationship === 'inputTo' ? 'Usata come input' : 'Elemento inserito',
    sources: sourcesOf(store.manifests?.[ing.active_manifest]),
  }));

  const sources = sourcesOf(active);
  for (const ing of ingredients) for (const k of ing.sources) if (!sources.includes(k)) sources.push(k);

  const gen = active?.claim_generator_info?.[0];
  return {
    found: true,
    title: active?.title,
    generator: gen?.name ? `${gen.name}${gen.version ? ` ${gen.version}` : ''}` : active?.claim_generator,
    signer: active?.signature_info?.common_name,
    signerOrg: active?.signature_info?.issuer,
    signedAt: active?.signature_info?.time,
    actions,
    sources,
    tampered: store.validation_state === 'Invalid' || tamperCodes.length > 0,
    tamperCodes,
    trusted: store.validation_state === 'Trusted',
    trustChecked: false,
    ingredients,
  };
}

const EMPTY: C2paResult = { found: false, actions: [], sources: [], tampered: false, tamperCodes: [], trusted: false, trustChecked: false, ingredients: [] };

// Elenco pubblico delle autorità di certificazione note (lo stesso usato dal
// sito Verify di Content Credentials). Se non si raggiunge (offline, rete
// bloccata) la lettura continua senza controllo di fiducia: l'integrità del
// file si verifica comunque.
const TRUST = {
  trustAnchors: 'https://contentcredentials.org/trust/anchors.pem',
};

function withTimeout<T>(p: Promise<T>, ms: number): Promise<T> {
  return Promise.race([p, new Promise<T>((_, rej) => setTimeout(() => rej(new Error('timeout')), ms))]);
}

export async function readC2pa(file: Blob, bytes: Uint8Array): Promise<C2paResult> {
  const marker = hasC2paMarker(bytes);
  if (!marker) return EMPTY;
  try {
    const { c2pa, mod } = await load();
    const type = file.type || 'image/jpeg';
    let reader = null;
    let trustChecked = false;
    if (navigator.onLine) {
      try {
        const ctx = new mod.Context({ verify: { verifyTrust: true }, trust: TRUST });
        reader = await withTimeout(mod.Reader.fromBlob(c2pa, type, file, ctx), 8000);
        trustChecked = true;
      } catch {
        reader = null;
      }
    }
    if (!reader) reader = await mod.Reader.fromBlob(c2pa, type, file, new mod.Context({ verify: { verifyTrust: false } }));
    if (!reader) return { ...EMPTY, unreadable: true };
    const store = await reader.manifestStore();
    await reader.free?.();
    return { ...summarize(store), trustChecked };
  } catch (e) {
    return { ...EMPTY, unreadable: true, error: e instanceof Error ? e.message : String(e) };
  }
}
