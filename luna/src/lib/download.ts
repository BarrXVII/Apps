import { isArtifact, useCapability } from './platform';

/** Salva un file: su claude.ai tramite la capacità "downloads", altrimenti con un link. */
export async function saveFile(filename: string, content: string, type: string): Promise<boolean> {
  if (isArtifact()) {
    const dl = await useCapability<{ save: (o: { filename: string; data: string | Blob }) => Promise<unknown> }>('downloads', 3000);
    if (!dl) return false;
    try {
      await dl.save({ filename, data: new Blob([content], { type }) });
      return true;
    } catch {
      return false;
    }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([content], { type }));
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  return true;
}
