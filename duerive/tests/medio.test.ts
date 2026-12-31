import { expect, it } from 'vitest';
import { sfida } from './sfida';
it('medio batte facile', () => {
  let v = 0; for (let i = 0; i < 14; i++) v += sfida(100 + i, 'medio', 'facile').p.esito;
  expect(v).toBeGreaterThan(2);
});
