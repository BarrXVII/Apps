// Rileva se Luna gira dentro claude.ai (artifact) o come PWA indipendente.
/* eslint-disable @typescript-eslint/no-explicit-any */
type ClaudeHost = { use: (name: string) => Promise<any>; hot?: any };

export function claudeHost(): ClaudeHost | null {
  const c = (window as any).claude;
  return c && typeof c.use === 'function' ? c : null;
}

export const isArtifact = () => claudeHost() !== null;

/** Ottiene una capacità di claude.ai con un limite di tempo; null se non disponibile. */
export async function useCapability<T = any>(name: string, timeoutMs = 10_000): Promise<T | null> {
  const c = claudeHost();
  if (!c) return null;
  return Promise.race([
    c.use(name).catch(() => null),
    new Promise<null>((r) => setTimeout(() => r(null), timeoutMs)),
  ]);
}
