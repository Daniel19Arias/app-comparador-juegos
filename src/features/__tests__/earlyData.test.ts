import { afterEach, describe, expect, it, vi } from 'vitest';
import { coverSources, epicQuery, PHONE_MAX } from '../../lib/imageSize';
import { takeEarly } from '../../lib/early';
import { earlyScript, freeGamesPath } from '../earlyData';

const IMG = 'https://cdn1.epicgames.com/spt-assets/abc/juego.png?h=1';

async function run(pathname: string, search = '', width = 390) {
  const rows = [{ image_url: IMG }];
  const links: Array<{ href?: string }> = [];
  const fetchMock = vi.fn(async () => ({ ok: true, json: async () => rows }));
  const win: { innerWidth: number; __early?: { url: string; body: Promise<unknown> } } = { innerWidth: width };
  const doc = { createElement: () => ({ setAttribute: () => {} }), head: { appendChild: (l: { href?: string }) => links.push(l) } };
  new Function('location', 'fetch', 'window', 'document', earlyScript('https://db.test', 'clave', freeGamesPath(8), { phone: epicQuery('md'), wide: epicQuery('lg'), phoneMax: PHONE_MAX }))({ pathname, search }, fetchMock, win, doc);
  await win.__early?.body;
  await new Promise((r) => setTimeout(r, 0));
  return { fetchMock, win, links };
}

describe('earlyScript', () => {
  it('pide la lista y precarga la misma portada que pintará la tarjeta', async () => {
    const { fetchMock, links } = await run('/');
    expect(fetchMock).toHaveBeenCalledWith(`https://db.test${freeGamesPath(8)}&apikey=clave`);
    expect(links.map((l) => l.href)).toEqual([coverSources(IMG, 'md')[0]]);
    expect((await run('/', '', 1440)).links.map((l) => l.href)).toEqual([coverSources(IMG, 'lg')[0]]);
  });

  it('no pide nada en otras páginas ni en la búsqueda', async () => {
    expect((await run('/ofertas')).fetchMock).not.toHaveBeenCalled();
    expect((await run('/', '?q=hades')).fetchMock).not.toHaveBeenCalled();
  });
});

describe('takeEarly', () => {
  afterEach(() => { (globalThis as { __early?: unknown }).__early = null; });

  it('se usa una sola vez y solo si es reciente', () => {
    const body = Promise.resolve([]);
    (globalThis as { __early?: unknown }).__early = { url: 'u', at: 1000, body };
    expect(takeEarly('otra', 2000)).toBeNull();
    expect(takeEarly('u', 2000)).toBe(body);
    expect(takeEarly('u', 2000)).toBeNull();
    (globalThis as { __early?: unknown }).__early = { url: 'u', at: 1000, body };
    expect(takeEarly('u', 100_000)).toBeNull();
  });
});
