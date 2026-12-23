import { Platform } from 'react-native';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const STORE = 'https://store.steampowered.com/api/storesearch/?term=sekiro';
const PROXY = 'https://proxy.test/store-proxy';
const res = (status: number) => new Response('{}', { status });
const load = async () => { vi.resetModules(); return (await vi.importActual<typeof import('../http')>('../http')).storeFetch; };

describe('storeFetch cuando la tienda limita al proxy', () => {
  const os = Platform.OS;
  const calls: string[] = [];
  const answer = (proxy: number, direct: number) => vi.stubGlobal('fetch', vi.fn(async (url: string) => { calls.push(url.startsWith(PROXY) ? 'proxy' : 'directo'); return res(url.startsWith(PROXY) ? proxy : direct); }));
  beforeEach(() => { calls.length = 0; vi.stubEnv('EXPO_PUBLIC_STORE_PROXY_URL', PROXY); });
  afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); vi.doUnmock('react-native'); });

  it('en el móvil pregunta directamente a la tienda', async () => {
    expect(os).toBe('ios');
    answer(429, 200);
    expect((await (await load())(STORE)).status).toBe(200);
    expect(calls).toEqual(['proxy', 'directo']);
  });
  it('si tampoco responde, se queda con el fallo del proxy', async () => {
    answer(503, 403);
    expect((await (await load())(STORE)).status).toBe(503);
  });
  it('si el proxy responde, no hay segunda petición', async () => {
    answer(200, 200);
    await (await load())(STORE);
    expect(calls).toEqual(['proxy']);
  });
  it('en la web no se intenta (CORS)', async () => {
    vi.doMock('react-native', () => ({ Platform: { OS: 'web' } }));
    answer(429, 200);
    expect((await (await load())(STORE)).status).toBe(429);
    expect(calls).toEqual(['proxy']);
  });
});
