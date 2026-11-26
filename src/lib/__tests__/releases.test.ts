import { describe, expect, it, vi } from 'vitest';
import { StoreError } from '../../stores/errors';
import { isReleaseNoise, parseGogCatalog, parseSteamDetailsDate, parseSteamFeatured, parseSteamReleaseDate, type ReleaseRow } from '../releases';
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

// Productos recortados de una respuesta REAL de catalog.gog.com (nov 2026).
const gogProduct = (o: Record<string, unknown>) => ({
  id: '1', productType: 'game', title: 'X', storeLink: 'https://www.gog.com/en/game/x', coverHorizontal: 'https://images.gog-statics.com/a.png',
  releaseDate: '2026.11.20', storeReleaseDate: '2026.11.20', price: null, ...o,
});
const money = (amount: string, discount: string | null = null) => ({ final: `${amount} €`, discount, finalMoney: { amount, currency: 'EUR', discount: '0.00' } });
const GOG_NOW = new Date('2026-11-25T12:00:00Z');

describe('parseGogCatalog', () => {
  const json = { products: [
    gogProduct({ id: '10', title: 'Soldiers at War', price: money('8.99', '-10%') }),
    gogProduct({ id: '11', title: 'Thief: The Dark Project Remastered', releaseDate: '2026.12.03', storeReleaseDate: '2026.12.03', price: money('29.99') }),
    gogProduct({ id: '12', title: 'Outward 2', releaseDate: '2027.02.08', storeReleaseDate: null }),
    gogProduct({ id: '13', title: 'Blacksmith Master', releaseDate: '2026.11.19', storeReleaseDate: '2025.05.15', price: money('9.99', '-50%') }),
    gogProduct({ id: '14', title: 'Shadow of the Road', releaseDate: '2027.03.10', storeReleaseDate: null }),
    gogProduct({ id: '15', title: 'Sin enlace', storeLink: 'javascript:alert(1)' }),
    gogProduct({ id: '16', title: 'Sin fecha', releaseDate: null, storeReleaseDate: null }),
    'basura', null,
  ] };
  const rows = parseGogCatalog(json, GOG_NOW);
  const by = (t: string) => rows.find((r) => r.title === t);

  it('separa nuevos y próximos con la fecha, precio y descuento', () => {
    expect(by('Soldiers at War')).toMatchObject({ store_id: 'gog', kind: 'new', release_date: '2026-11-20', price: 8.99, currency: 'EUR', discount_pct: 10, image_url: 'https://images.gog-statics.com/a.png' });
    expect(by('Thief: The Dark Project Remastered')).toMatchObject({ kind: 'upcoming', release_date: '2026-12-03', price: 29.99 });
    expect(by('Outward 2')).toMatchObject({ kind: 'upcoming', release_date: '2027-02-08', price: null, currency: null });
  });
  it('una reedición antigua (storeReleaseDate viejo) no es novedad', () => {
    expect(by('Blacksmith Master')).toBeUndefined();
  });
  it('descarta lo muy lejano, sin enlace http(s), sin fecha o con forma rara', () => {
    for (const t of ['Shadow of the Road', 'Sin enlace', 'Sin fecha']) expect(by(t)).toBeUndefined();
    expect(rows).toHaveLength(3);
  });
  it('falla con StoreError si no hay products', () => {
    expect(() => parseGogCatalog({}, GOG_NOW)).toThrow(StoreError);
    expect(() => parseGogCatalog(null, GOG_NOW)).toThrow(StoreError);
  });
  it('limita cuántos devuelve y ordena (nuevos recientes primero, próximos cercanos primero)', () => {
    const many = { products: Array.from({ length: 40 }, (_, i) => gogProduct({ id: `n${i}`, title: `Nuevo ${i}`, releaseDate: `2026.11.${String(1 + (i % 24)).padStart(2, '0')}`, storeReleaseDate: `2026.11.${String(1 + (i % 24)).padStart(2, '0')}` })) };
    const out = parseGogCatalog(many, GOG_NOW);
    expect(out).toHaveLength(12);
    expect(out[0].release_date! >= out[11].release_date!).toBe(true);
  });
});

describe('runReleasesIngest con GOG', () => {
  const steam = { new_releases: { items: [{ id: 1, name: 'Juego Nuevo', final_price: 1999, currency: 'EUR' }] }, coming_soon: { items: [] } };
  const base = { fetchFeatured: async () => steam, fetchDetails: async () => ({}), dryRun: false, now: GOG_NOW, log: () => {} };
  it('guarda Steam y GOG juntos', async () => {
    const upsert = vi.fn(async () => {});
    const n = await runReleasesIngest({ ...base, upsert, fetchGog: async () => ({ products: [gogProduct({ id: '10', title: 'Soldiers at War' })] }) });
    expect(n).toBe(2);
    expect((upsert.mock.calls[0] as unknown as [ReleaseRow[]])[0].map((r) => r.store_id)).toEqual(['steam', 'gog']);
  });
  it('si GOG falla, Steam se guarda igual y se avisa en el registro', async () => {
    const upsert = vi.fn(async () => {});
    const log = vi.fn();
    const n = await runReleasesIngest({ ...base, log, upsert, fetchGog: async () => { throw new Error('caído'); } });
    expect(n).toBe(1);
    expect(upsert).toHaveBeenCalledTimes(1);
    expect(log.mock.calls.some((c) => String(c[0]).includes('GOG no disponible'))).toBe(true);
  });
});
