import { describe, expect, it, vi } from 'vitest';
import { publishLive, subscribeLive } from '../liveData';

describe('liveData', () => {
  it('avisa a los demás oyentes de la misma clave y no al que publica', () => {
    const a = {};
    const b = {};
    const fa = vi.fn();
    const fb = vi.fn();
    const offA = subscribeLive('k', (v, from) => from !== a && fa(v));
    const offB = subscribeLive('k', (v) => fb(v));
    publishLive('k', [1], a);
    expect(fa).not.toHaveBeenCalled();
    expect(fb).toHaveBeenCalledWith([1]);
    offA();
    offB();
    publishLive('k', [2], b);
    expect(fb).toHaveBeenCalledTimes(1);
  });
  it('no mezcla claves', () => {
    const f = vi.fn();
    const off = subscribeLive('x', f);
    publishLive('y', 1, {});
    expect(f).not.toHaveBeenCalled();
    off();
  });
});
