import { describe, expect, it } from 'vitest';
import { changesOf, MAX_MSG, newRoom, open, sealChunks, seal } from './live';
import { mergeInto, payloadOf, type SyncPayload } from './couple';
import { emptyCouple } from './types';

describe('tempo reale', () => {
  it('cifra e decifra; con un’altra chiave non si legge', async () => {
    const r = newRoom();
    expect(r.topic).toMatch(/^spunta-[A-Za-z0-9]{24}$/);
    const t = await seal({ ciao: 'mondo' }, r.key);
    expect(t).not.toContain('mondo');
    expect(await open(t, r.key)).toEqual({ ciao: 'mondo' });
    expect(await open(t, newRoom().key)).toBeNull();
  });
  it('divide gli aggiornamenti grandi in messaggi piccoli che, uniti, ridanno tutto', async () => {
    const { key } = newRoom();
    const c = emptyCouple();
    c.partner = 'p';
    for (let i = 0; i < 300; i++) c.items.push({ id: `i${i}-${Math.random().toString(36).slice(2)}`, date: '2026-01-01', desc: `Spesa numero ${i} ${Math.random().toString(36)}`, emoji: '🛒', amount: 1000 + i, paidBy: i % 2 ? c.me : 'p', share: 50, at: 1000 + i });
    const chunks = await sealChunks(payloadOf(c, 'A'), key);
    expect(chunks.length).toBeGreaterThan(1);
    for (const t of chunks) expect(t.length).toBeLessThanOrEqual(MAX_MSG);
    const other = emptyCouple();
    other.me = 'p';
    for (const t of chunks) mergeInto(other, (await open<SyncPayload>(t, key))!);
    expect(other.items).toHaveLength(300);
  });
  it('manda solo le novità e adotta lo stesso canale', () => {
    const a = emptyCouple();
    a.room = { topic: 'spunta-b', key: 'k1' };
    a.items.push({ id: '1', date: '2026-01-01', desc: 'x', emoji: '🛒', amount: 100, paidBy: a.me, share: 50, at: 10 });
    a.items.push({ id: '2', date: '2026-01-01', desc: 'y', emoji: '🛒', amount: 100, paidBy: a.me, share: 50, at: 20 });
    expect(changesOf(a, 'A', 15)!.items.map((x) => x.id)).toEqual(['2']);
    expect(changesOf(a, 'A', 25)).toBeNull();
    // Il codice porta il canale; chi lo riceve lo adotta.
    const b = emptyCouple();
    mergeInto(b, payloadOf(a, 'A'));
    expect(b.room).toEqual({ topic: 'spunta-b', key: 'k1' });
    // Due canali diversi: entrambi tengono quello con il nome più piccolo.
    const c = emptyCouple();
    c.room = { topic: 'spunta-a', key: 'k2' };
    mergeInto(c, { ...payloadOf(a, 'A') });
    expect(c.room.topic).toBe('spunta-a');
    const a2 = structuredClone(a);
    mergeInto(a2, payloadOf(c, 'C'));
    expect(a2.room?.topic).toBe('spunta-a');
  });
});
