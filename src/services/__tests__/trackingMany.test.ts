import { describe, it, expect } from 'vitest';
import { requestTrackingMany, MAX_TRACK_BATCH } from '../tracking';

const items = (n: number) => Array.from({ length: n }, (_, i) => ({ key: `k${i}`, title: `T${i}` }));

describe('requestTrackingMany', () => {
  it('recoge las claves aceptadas e ignora errores', async () => {
    const r = await requestTrackingMany(items(3), async (t) => (t === 'T1' ? 'error' : 'ok'));
    expect(r).toEqual({ done: ['k0', 'k2'], full: false });
  });
  it('para al llenarse', async () => {
    let calls = 0;
    const r = await requestTrackingMany(items(5), async () => (++calls === 3 ? 'full' : 'ok'));
    expect(r).toEqual({ done: ['k0', 'k1'], full: true });
    expect(calls).toBe(3);
  });
  it('respeta el tope por lote', async () => {
    let calls = 0;
    await requestTrackingMany(items(50), async () => { calls++; return 'ok'; });
    expect(calls).toBe(MAX_TRACK_BATCH);
  });
});
