import { describe, expect, it, vi } from 'vitest';
import { StoreError } from '../../stores/errors';
import { isReleaseNoise, parseSteamDetailsDate, parseSteamFeatured, parseSteamReleaseDate, type ReleaseRow } from '../releases';
import { runReleasesIngest } from '../releasesIngest';

const NOW = new Date('2026-11-25T12:00:00Z');
// Fixtures inventados con la forma descrita (no verificada contra la red real).
const featured = {
  specials: { items: [{ id: 9, name: 'No cuenta' }] },
  new_releases: { items: [
    { id: 1, name: 'Juego Nuevo', final_price: 1999, currency: 'EUR', discount_percent: 0, header_image: 'https://img/1.jpg' },
    { id: 2, name: 'Gratis Nuevo', final_price: 0, currency: 'EUR', large_capsule_image: 'https://img/2.jpg' },
    { id: 3 }, 'basura', null,
  ] },
  coming_soon: { items: [{ id: 4, name: 'Juego Futuro', header_image: 'https://img/4.jpg' }] },
};

describe('parseSteamReleaseDate', () => {
  it('acepta fechas completas en inglés', () => {
    expect(parseSteamReleaseDate('Nov 25, 2026')).toBe('2026-11-25');
    expect(parseSteamReleaseDate('5 Mar, 2027')).toBe('2027-03-05');
    expect(parseSteamReleaseDate('Sept 3, 2026')).toBe('2026-09-03');
  });
  it('rechaza lo impreciso', () => {
    for (const t of ['Q1 2027', '2027', 'Coming soon', 'To be announced', '', null, 5, 'Nov 40, 2026']) expect(parseSteamReleaseDate(t)).toBeNull();
  });
});

describe('parseSteamDetailsDate', () => {
  it('lee data.release_date.date', () => {
    expect(parseSteamDetailsDate({ '4': { success: true, data: { release_date: { coming_soon: true, date: 'Dec 1, 2026' } } } }, '4')).toBe('2026-12-01');
  });
  it('success false o forma rara -> null', () => {
    expect(parseSteamDetailsDate({ '4': { success: false } }, '4')).toBeNull();
    expect(parseSteamDetailsDate(null, '4')).toBeNull();
  });
});

describe('parseSteamFeatured', () => {
  it('separa nuevos y próximos, con precios válidos y sin basura', () => {
    const rows = parseSteamFeatured(featured, NOW);
    expect(rows.map((r) => [r.kind, r.store_game_id, r.price])).toEqual([['new', '1', 19.99], ['new', '2', null], ['upcoming', '4', null]]);
    expect(rows[0]).toMatchObject({ currency: 'EUR', url: 'https://store.steampowered.com/app/1', image_url: 'https://img/1.jpg' });
    expect(rows[1].image_url).toBe('https://img/2.jpg');
  });
  it('sin listas -> StoreError parse', () => {
    expect(() => parseSteamFeatured({ specials: {} })).toThrow(StoreError);
    expect(() => parseSteamFeatured(null)).toThrow(StoreError);
  });
});

describe('runReleasesIngest', () => {
  const deps = (over = {}) => ({
    fetchFeatured: async () => featured,
    fetchDetails: async () => ({ '4': { success: true, data: { release_date: { date: 'Dec 1, 2026' } } } }),
    upsert: vi.fn(async (_rows: ReleaseRow[]) => {}),
    dryRun: false,
    now: NOW,
    log: () => {},
    ...over,
  });
  it('completa la fecha de los próximos y hace upsert', async () => {
    const d = deps();
    expect(await runReleasesIngest(d)).toBe(3);
    const rows = d.upsert.mock.calls[0][0];
    expect(rows.find((r) => r.kind === 'upcoming')?.release_date).toBe('2026-12-01');
  });
  it('dry-run no escribe', async () => {
    const d = deps({ dryRun: true });
    await runReleasesIngest(d);
    expect(d.upsert).not.toHaveBeenCalled();
  });
  it('un fallo al pedir una fecha no rompe la ingesta; ese próximo (sin fecha) no se guarda', async () => {
    const d = deps({ fetchDetails: async () => { throw new Error('429'); } });
    expect(await runReleasesIngest(d)).toBe(2);
    expect(d.upsert.mock.calls[0][0].every((r) => r.kind === 'new')).toBe(true);
  });
  it('un fallo de la lista principal se propaga y no escribe', async () => {
    const d = deps({ fetchFeatured: async () => { throw new StoreError('http', 'steam'); } });
    await expect(runReleasesIngest(d)).rejects.toThrow();
    expect(d.upsert).not.toHaveBeenCalled();
  });
});

describe('isReleaseNoise', () => {
  it('detecta demos, DLC y packs', () => {
    for (const t of ['Clocks Sleep at Zero Demo', 'DPS - Character Pack : Geumeum', 'Traymon World - Tamer Set II', 'Game Soundtrack', 'Game - Season Pass', 'Hades Playtest', 'Starter Pack']) {
      expect(isReleaseNoise(t)).toBe(true);
    }
  });
  it('no marca juegos normales', () => {
    for (const t of ['Hades II', 'Pocket Dynasty', 'Company of Heroes 3: Operation Torch', 'Pack Rat Adventures', 'Grand Theft Auto VI']) {
      expect(isReleaseNoise(t)).toBe(false);
    }
  });
  it('la ingesta descarta ruido y próximos sin fecha', async () => {
    const upsert = vi.fn(async (_rows: ReleaseRow[]) => {});
    const feat = { new_releases: { items: [{ id: 1, name: 'Juego Bueno' }, { id: 2, name: 'Algo Demo' }] },
      coming_soon: { items: [{ id: 3, name: 'Futuro Con Fecha' }, { id: 4, name: 'Futuro Sin Fecha' }] } };
    const details = async (id: string) => (id === '3' ? { '3': { success: true, data: { release_date: { date: 'Dec 2, 2026' } } } } : { [id]: { success: false } });
    const n = await runReleasesIngest({ fetchFeatured: async () => feat, fetchDetails: details, upsert, dryRun: false, now: NOW, log: () => {} });
    expect(n).toBe(2);
    expect(upsert.mock.calls[0][0].map((r) => r.title)).toEqual(['Juego Bueno', 'Futuro Con Fecha']);
  });
});
