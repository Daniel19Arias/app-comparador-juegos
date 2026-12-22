import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fetchGameDeals } from '../deals';

const row = (game_title: string, store: string, price: number) => ({ game_title, store, price, regular_price: 59.99, discount_pct: 90, currency: 'EUR', url: `https://x.test/${store}`, image_url: null });

describe('fetchGameDeals', () => {
  beforeEach(() => {
    vi.stubEnv('EXPO_PUBLIC_SUPABASE_URL', 'https://db.test');
    vi.stubEnv('EXPO_PUBLIC_SUPABASE_ANON_KEY', 'pub');
  });
  afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

  it('pide por el comienzo del título y devuelve solo versiones de ese juego, de más barata a más cara', async () => {
    const fetchMock = vi.fn(async (_url: string) => new Response(JSON.stringify([
      row('Battlefield™ 2042 para Xbox One y Xbox Series X|S', 'xbox', 3.99),
      row('Battlefield™ 2042 para Xbox One', 'xbox', 3.49),
      row('Battlefield™ 2042 - Pack de armas', 'steam', 0.5),
      row('Battlefield™ 2042', 'steam', 2.99),
    ])));
    vi.stubGlobal('fetch', fetchMock);
    const r = await fetchGameDeals('Battlefield™ 2042', 'ES');
    expect(r.map((d) => d.price)).toEqual([2.99, 3.49, 3.99]);
    expect(fetchMock.mock.calls[0][0]).toContain('&game_title=ilike.Battlefield*2042*&');
  });

  it('conserva los acentos y no deja pasar caracteres del filtro', async () => {
    const fetchMock = vi.fn(async (_url: string) => new Response('[]'));
    vi.stubGlobal('fetch', fetchMock);
    await fetchGameDeals('Pokémon: (Esmeralda), *&x=1', 'ES');
    const filter = fetchMock.mock.calls[0][0].match(/game_title=ilike\.([^&]*)&/)?.[1] ?? '';
    expect(decodeURIComponent(filter)).toBe('Pokémon*Esmeralda*x*1*');
  });

  it('con error o sin título devuelve una lista vacía', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('x', { status: 500 })));
    expect(await fetchGameDeals('Hades', 'ES')).toEqual([]);
    expect(await fetchGameDeals('™', 'ES')).toEqual([]);
  });
});
