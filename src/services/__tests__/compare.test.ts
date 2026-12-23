import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { clearCompareCache, compareGame } from '../compare';
import { LruCache, cacheKey } from '../cache';
import { combineSignals, isAbortError } from '../../lib/abort';
import { StoreError } from '../../stores/errors';
import type { Offer, StoreAdapter } from '../../stores/types';

const offer = (title: string): Offer => ({
  store: 'steam', gameTitle: title, storeGameId: title, price: 10, currency: 'EUR', url: 'u', fetchedAt: 'now',
});
const ok = (title = 'Hades'): StoreAdapter => ({ id: 'steam', name: 'Steam', search: vi.fn(async () => [offer(title)]) });
const failing: StoreAdapter = { id: 'gog', name: 'GOG', search: vi.fn(async () => { throw new Error('boom'); }) };
const hanging = (seen: { signal?: AbortSignal }): StoreAdapter => ({
  id: 'epic', name: 'Epic',
  search: (_q, _c, signal) => { seen.signal = signal; return new Promise(() => {}); },
});

beforeEach(() => clearCompareCache());
afterEach(() => vi.useRealTimers());

describe('cancelación', () => {
  it('signal ya abortado rechaza con AbortError sin llamar a las tiendas', async () => {
    const a = ok();
    const c = new AbortController(); c.abort();
    const err = await compareGame('hades', 'ES', c.signal, [a]).catch((e) => e);
    expect(isAbortError(err)).toBe(true);
    expect(a.search).not.toHaveBeenCalled();
  });

  it('abortar durante la búsqueda rechaza con AbortError, no como fallo, y no cachea', async () => {
    const seen: { signal?: AbortSignal } = {};
    const c = new AbortController();
    const p = compareGame('hades', 'ES', c.signal, [hanging(seen)]);
    c.abort();
    expect(isAbortError(await p.catch((e) => e))).toBe(true);
    expect(seen.signal?.aborted).toBe(true);
  });

  it('timeout aborta el fetch y cuenta como fallo de la tienda', async () => {
    vi.useFakeTimers();
    const seen: { signal?: AbortSignal } = {};
    const p = compareGame('hades', 'ES', undefined, [hanging(seen)]);
    await vi.advanceTimersByTimeAsync(8000);
    const r = await p;
    expect(seen.signal?.aborted).toBe(true);
    expect(r.failed).toHaveLength(1);
    expect(r.failed[0].reason).toBe('Tiempo de espera agotado');
  });
});

describe('caché', () => {
  it('hit: segunda llamada no consulta tiendas; clave normalizada', async () => {
    const a = ok();
    await compareGame('Hades', 'ES', undefined, [a]);
    await compareGame('  HADES ', 'ES', undefined, [a]);
    expect(a.search).toHaveBeenCalledTimes(1);
    await compareGame('Hades', 'US', undefined, [a]);
    expect(a.search).toHaveBeenCalledTimes(2);
    expect(cacheKey('Hades', 'ES')).toBe(cacheKey(' hades', 'ES'));
  });

  it('no devuelve datos cacheados si el signal está abortado', async () => {
    const a = ok();
    await compareGame('hades', 'ES', undefined, [a]);
    const c = new AbortController(); c.abort();
    expect(isAbortError(await compareGame('hades', 'ES', c.signal, [a]).catch((e) => e))).toBe(true);
  });

  it('no cachea si falla alguna tienda', async () => {
    const a = ok();
    const r = await compareGame('hades', 'ES', undefined, [a, failing]);
    expect(r.failed).toHaveLength(1);
    await compareGame('hades', 'ES', undefined, [a, failing]);
    expect(a.search).toHaveBeenCalledTimes(2);
  });

  it('TTL de 5 min', async () => {
    vi.useFakeTimers();
    const a = ok();
    await compareGame('hades', 'ES', undefined, [a]);
    vi.advanceTimersByTime(4 * 60 * 1000);
    await compareGame('hades', 'ES', undefined, [a]);
    expect(a.search).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(61 * 1000);
    await compareGame('hades', 'ES', undefined, [a]);
    expect(a.search).toHaveBeenCalledTimes(2);
  });

  it('LRU: expulsa la menos usada al superar 30', () => {
    const c = new LruCache<number>();
    for (let i = 0; i < 30; i++) c.set(`k${i}`, i);
    c.get('k0'); // k0 pasa a ser la más reciente
    c.set('k30', 30);
    expect(c.size).toBe(30);
    expect(c.get('k1')).toBeUndefined();
    expect(c.get('k0')).toBe(0);
  });
});

describe('combineSignals', () => {
  it('aborta si cualquiera aborta', () => {
    const a = new AbortController(); const b = new AbortController();
    const { signal } = combineSignals(a.signal, b.signal, undefined);
    expect(signal.aborted).toBe(false);
    b.abort();
    expect(signal.aborted).toBe(true);
  });
  it('nace abortada si alguna lo está y cleanup quita listeners', () => {
    const a = new AbortController(); a.abort();
    expect(combineSignals(a.signal).signal.aborted).toBe(true);
    const b = new AbortController();
    const { signal, cleanup } = combineSignals(b.signal);
    cleanup(); b.abort();
    expect(signal.aborted).toBe(false);
  });
});

describe('resultados progresivos', () => {
  it('avisa con cada tienda que responde y el resultado final suma todas', async () => {
    const fast = ok('Hades');
    const slow: StoreAdapter = { id: 'gog', name: 'GOG', search: async () => { await new Promise((r) => setTimeout(r, 20)); return [{ ...offer('Hades'), store: 'gog' }]; } };
    const partials: number[] = [];
    const res = await compareGame('hades', 'ES', undefined, [fast, slow], 8000, (p) => partials.push(p.games[0].offers.length));
    expect(partials).toEqual([1, 2]);
    expect(res.games[0].offers).toHaveLength(2);
  });

  it('no avisa por tiendas caídas ni vacías', async () => {
    const partials: unknown[] = [];
    await compareGame('hades', 'ES', undefined, [failing], 8000, (p) => partials.push(p));
    expect(partials).toHaveLength(0);
  });
});

describe('segunda vuelta con el título completo', () => {
  it('una tienda sin resultados para una abreviatura se repite con el título que sí encontró otra', async () => {
    const ps: StoreAdapter = { id: 'playstation', name: 'PlayStation', search: vi.fn(async () => [{ ...offer('Red Dead Redemption 2'), store: 'playstation' as const }]) };
    const steam: StoreAdapter = {
      id: 'steam', name: 'Steam',
      search: vi.fn(async (q: string) => (q === 'Red Dead Redemption 2' ? [offer('Red Dead Redemption 2')] : [])),
    };
    const r = await compareGame('rdrii', 'ES', undefined, [ps, steam]);
    expect(steam.search).toHaveBeenCalledTimes(2);
    expect(ps.search).toHaveBeenCalledTimes(1);
    expect(r.games[0].offers.map((o) => o.store).sort()).toEqual(['playstation', 'steam']);
  });
  it('si ninguna tienda encuentra nada no hay segunda vuelta', async () => {
    const none: StoreAdapter = { id: 'steam', name: 'Steam', search: vi.fn(async () => []) };
    await compareGame('zzz', 'ES', undefined, [none]);
    expect(none.search).toHaveBeenCalledTimes(1);
  });
});

describe('segunda vuelta con una errata', () => {
  it('«read dead redemption 2»: Steam devuelve otro juego y se repite con el título correcto', async () => {
    const ps: StoreAdapter = { id: 'playstation', name: 'PlayStation', search: vi.fn(async () => [{ ...offer('Red Dead Redemption 2'), store: 'playstation' as const }]) };
    const steam: StoreAdapter = {
      id: 'steam', name: 'Steam',
      search: vi.fn(async (q: string) => (q === 'Red Dead Redemption 2' ? [offer('Red Dead Redemption 2')] : [offer('Dead Island 2')])),
    };
    const r = await compareGame('read dead redemption 2', 'ES', undefined, [ps, steam]);
    const rdr = r.games.find((g) => g.title === 'Red Dead Redemption 2')!;
    expect(rdr.offers.map((o) => o.store).sort()).toEqual(['playstation', 'steam']);
  });
});

describe('orden con una errata', () => {
  it('las ediciones del juego correcto salen y los juegos baratos sin relación no', async () => {
    const mk = (store: 'xbox' | 'gog', title: string, price: number): Offer => ({ ...offer(title), store, price });
    const ps: StoreAdapter = { id: 'playstation', name: 'PlayStation', search: vi.fn(async () => [{ ...offer('Red Dead Redemption 2'), store: 'playstation' as const, price: 59.99 }]) };
    const x: StoreAdapter = { id: 'xbox', name: 'Xbox', search: vi.fn(async () => [mk('xbox', 'Red Dead Redemption 2: Ultimate Edition', 99.99)]) };
    const gog: StoreAdapter = { id: 'gog', name: 'GOG', search: vi.fn(async () => [mk('gog', 'Koira', 3)]) };
    const r = await compareGame('red dead redeption 2', 'ES', undefined, [ps, x, gog]);
    const titles = r.games.map((g) => g.title);
    expect(titles).toEqual(['Red Dead Redemption 2', 'Red Dead Redemption 2: Ultimate Edition']);
  });
});

describe('lo que se escribe frente a lo que entienden las tiendas', () => {
  const store = (id: Offer['store'], answers: Record<string, string[]>): StoreAdapter => ({
    id, name: id, search: vi.fn(async (q: string) => (answers[q] ?? []).map((t) => ({ ...offer(t), store: id }))),
  });

  it('una errata sin resultados buenos se busca corregida y se dice', async () => {
    const steam = store('steam', { sequiro: ['El Escudero Valiente'], sekiro: ['Sekiro™: Shadows Die Twice - GOTY Edition'] });
    const seen: string[][] = [];
    const r = await compareGame('sequiro', 'ES', undefined, [steam], 8000, (p) => seen.push(p.games.map((g) => g.title)));
    expect(r.searched).toBe('sekiro');
    expect(r.games.map((g) => g.title)).toEqual(['Sekiro™: Shadows Die Twice - GOTY Edition']);
    expect(seen.flat()).not.toContain('El Escudero Valiente');
  });

  it('un apodo se busca con el nombre completo', async () => {
    const steam = store('steam', { "Baldur's Gate 3": ["Baldur's Gate 3"] });
    const r = await compareGame('bg3', 'ES', undefined, [steam]);
    expect(r).toMatchObject({ searched: "Baldur's Gate 3", games: [{ title: "Baldur's Gate 3" }] });
  });

  it('«dark souls 3» encuentra DARK SOULS III y completa la tienda que no entiende el número', async () => {
    const steam = store('steam', { 'dark souls 3': ['DARK SOULS: REMASTERED', 'DARK SOULS III'] });
    const xbox = store('xbox', { 'DARK SOULS III': ['DARK SOULS III'] });
    const r = await compareGame('dark souls 3', 'ES', undefined, [steam, xbox]);
    expect(r.games[0].title).toBe('DARK SOULS III');
    expect(r.games[0].offers.map((o) => o.store).sort()).toEqual(['steam', 'xbox']);
    expect(r.searched).toBeUndefined();
  });

  it('un favorito guardado con la edición también se encuentra donde solo se vende sin ella en el buscador', async () => {
    const xbox = store('xbox', { 'Sekiro: Shadows Die Twice - GOTY Edition': ['Sekiro: Shadows Die Twice - Edición Juego del Año'] });
    const steam = store('steam', { 'sekiro shadows die twice': ['Sekiro: Shadows Die Twice - GOTY Edition'] });
    const r = await compareGame('Sekiro: Shadows Die Twice - GOTY Edition', 'ES', undefined, [xbox, steam]);
    expect(r.games).toHaveLength(1);
    expect(r.games[0].offers).toHaveLength(2);
  });

  it('un fallo pasajero se reintenta una vez; uno definitivo no', async () => {
    const flaky: StoreAdapter = { id: 'gog', name: 'GOG', search: vi.fn().mockRejectedValueOnce(new StoreError('http', 'gog', 'gog: HTTP 503')).mockResolvedValue([offer('Hades')]) };
    expect((await compareGame('hades', 'ES', undefined, [flaky])).failed).toEqual([]);
    const blocked: StoreAdapter = { id: 'epic', name: 'Epic', search: vi.fn().mockRejectedValue(new StoreError('http', 'epic', 'epic: HTTP 403')) };
    expect((await compareGame('celeste', 'ES', undefined, [blocked])).failed).toHaveLength(1);
    expect(blocked.search).toHaveBeenCalledTimes(1);
  });

  it('si nada encaja y no hay corrección, no se esconde lo que han dado las tiendas', async () => {
    const steam = store('steam', { qwxz: ['Otra cosa'] });
    expect((await compareGame('qwxz', 'ES', undefined, [steam])).games).toHaveLength(1);
  });
});
