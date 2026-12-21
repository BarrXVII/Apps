import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { DataConnection } from 'peerjs';
import { GIVE_UP_MS, QUIET_MS, wrap } from '../src/net/coop';

/** un canale finto: tiene i gestori e conta i battiti mandati */
function fakeConn() {
  const h: Record<string, ((d?: unknown) => void)[]> = {};
  const sent: unknown[] = [];
  const c = {
    open: true,
    peer: 'amico',
    on(ev: string, f: (d?: unknown) => void) {
      (h[ev] ??= []).push(f);
    },
    send(m: unknown) {
      sent.push(m);
    },
    close() {},
    emit(ev: string, d?: unknown) {
      for (const f of h[ev] ?? []) f(d);
    },
    sent,
  };
  return c;
}
const fakePeer = () => ({ destroy: vi.fn(), reconnect: vi.fn(), disconnected: false, destroyed: false });

describe('collegamento in due: il battito', () => {
  beforeEach(() => vi.useFakeTimers({ now: 1_000_000 }));
  afterEach(() => vi.useRealTimers());

  it('un silenzio breve (8 s) non fa cadere niente', () => {
    const l = wrap(fakePeer(), 'ABCD', null);
    const c = fakeConn();
    l.attach(c as unknown as DataConnection);
    const wob = vi.fn();
    l.onWobble = wob;
    vi.advanceTimersByTime(8000);
    expect(wob).not.toHaveBeenCalled();
    expect(c.sent.filter((m) => (m as { t: string }).t === 'battito').length).toBeGreaterThanOrEqual(7);
  });

  it('un fotogramma lungo da noi (pagina ferma 12 s) non conta come silenzio dell’altro', () => {
    const l = wrap(fakePeer(), 'ABCD', null);
    l.attach(fakeConn() as unknown as DataConnection);
    const wob = vi.fn();
    l.onWobble = wob;
    // il tempo vero passa ma nessun timer gira (pagina bloccata), poi riparte
    vi.setSystemTime(Date.now() + 12000);
    vi.advanceTimersByTime(1000);
    expect(wob).not.toHaveBeenCalled();
  });

  it('dopo un silenzio lungo, se l’altro riparla sullo stesso canale il collegamento torna buono', () => {
    const l = wrap(fakePeer(), 'ABCD', null);
    const c = fakeConn();
    l.attach(c as unknown as DataConnection);
    const wob = vi.fn();
    const close = vi.fn();
    l.onWobble = wob;
    l.onClose = close;
    vi.advanceTimersByTime(QUIET_MS + 1500);
    expect(wob).toHaveBeenLastCalledWith(true);
    c.emit('data', { t: 'battito' });
    expect(wob).toHaveBeenLastCalledWith(false);
    vi.advanceTimersByTime(5000);
    expect(close).not.toHaveBeenCalled();
  });

  it('chi si è unito richiama da solo; chi ospita aspetta a lungo prima di chiudere', () => {
    const redial = vi.fn();
    const l = wrap(fakePeer(), 'ABCD', redial);
    l.attach(fakeConn() as unknown as DataConnection);
    const close = vi.fn();
    l.onClose = close;
    vi.advanceTimersByTime(QUIET_MS + 1500);
    expect(redial).toHaveBeenCalled();
    vi.advanceTimersByTime(60000);
    expect(close).not.toHaveBeenCalled();
    expect(redial.mock.calls.length).toBeGreaterThan(5);
    // un nuovo canale riprende la stessa partita
    const wob = vi.fn();
    l.onWobble = wob;
    l.attach(fakeConn() as unknown as DataConnection);
    expect(wob).toHaveBeenCalledWith(false);
    expect(l.dropped).toBe(false);
  });

  it('se l’altro non torna mai, alla fine la partita si chiude', () => {
    const l = wrap(fakePeer(), 'ABCD', null);
    l.attach(fakeConn() as unknown as DataConnection);
    const close = vi.fn();
    l.onClose = close;
    vi.advanceTimersByTime(QUIET_MS + GIVE_UP_MS + 3000);
    expect(close).toHaveBeenCalledTimes(1);
  });
});
