import { readC2pa, type C2paResult } from './c2pa';
import { readMeta, type MetaResult } from './meta';
import { judge, type Verdict } from './verdict';

export interface Analysis {
  file: File;
  url: string;
  size: number;
  c2pa: C2paResult;
  meta: MetaResult;
  verdict: Verdict;
}

export async function analyze(file: File): Promise<Analysis> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  const [meta, c2pa] = await Promise.all([readMeta(bytes, file.name), readC2pa(file, bytes)]);
  return { file, url: URL.createObjectURL(file), size: file.size, c2pa, meta, verdict: judge(c2pa, meta) };
}
