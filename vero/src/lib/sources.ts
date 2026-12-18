// "Digital source type" (IPTC): come è nata un'immagine. Lo usano sia le
// Content Credentials sia i metadati XMP (Google, Meta, Adobe…).

export type SourceKind = 'ai' | 'ai-edit' | 'algorithm' | 'camera' | 'scan' | 'screen' | 'composite' | 'human-edit';

const MAP: Record<string, SourceKind> = {
  trainedalgorithmicmedia: 'ai',
  compositewithtrainedalgorithmicmedia: 'ai-edit',
  algorithmicallyenhanced: 'ai-edit',
  algorithmicmedia: 'algorithm',
  compositesynthetic: 'ai-edit',
  digitalcapture: 'camera',
  computationalcapture: 'camera',
  negativefilm: 'scan',
  positivefilm: 'scan',
  print: 'scan',
  screencapture: 'screen',
  compositecapture: 'composite',
  composite: 'composite',
  minorhumanedits: 'human-edit',
  humanedits: 'human-edit',
  digitalart: 'human-edit',
  virtualrecording: 'screen',
};

export function describeSource(uri: unknown): SourceKind | null {
  if (typeof uri !== 'string' || !uri) return null;
  const key = uri.split('/').pop()!.toLowerCase();
  return MAP[key] ?? null;
}

export const SOURCE_LABEL: Record<SourceKind, string> = {
  ai: 'Generata dall’intelligenza artificiale',
  'ai-edit': 'Modificata con l’intelligenza artificiale',
  algorithm: 'Creata da un programma',
  camera: 'Scattata da una fotocamera',
  scan: 'Scansione di una foto o di una stampa',
  screen: 'Screenshot o registrazione dello schermo',
  composite: 'Unione di più immagini',
  'human-edit': 'Modificata o disegnata da una persona',
};

export const isAi = (k: SourceKind) => k === 'ai' || k === 'ai-edit' || k === 'algorithm';
