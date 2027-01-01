import { expect, it } from 'vitest';
import { sfida } from './sfida';
it('difficile batte medio', () => {
  let v = 0; for (let i = 0; i < 36; i++) v += sfida(200 + i, 'difficile', 'medio').p.esito;
  expect(v).toBeGreaterThan(2);
}, 150_000);
