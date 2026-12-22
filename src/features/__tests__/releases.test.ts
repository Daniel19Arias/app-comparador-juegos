import { describe, expect, it } from 'vitest';
import { dedupeNew, mergeUpcoming, parseReleases, parseUpcomingList, releaseStatus } from '../releases';
import upcomingJson from '../../../data/upcoming.json';

const row = (o: Record<string, unknown> = {}) => ({
  title: 'Juego', store: 'steam', url: 'https://store.steampowered.com/app/1', image_url: null, kind: 'new',
  release_date: null, price: '19.99', currency: 'EUR', discount_pct: 0, ...o,
});

describe('parseReleases', () => {
  it('valida, convierte numeric y descarta basura y duplicados', () => {
    const out = parseReleases([row(), row(), row({ store: 'nope' }), row({ url: 'javascript:x' }), row({ kind: 'x' }), null]);
    expect(out).toHaveLength(1);
    expect(out[0]).toMatchObject({ price: 19.99, currency: 'EUR', confirmed: false, releaseDate: null });
  });
  it('fecha válida => confirmada; no lista => []', () => {
    expect(parseReleases([row({ kind: 'upcoming', release_date: '2026-12-01' })])[0]).toMatchObject({ releaseDate: '2026-12-01', confirmed: true });
    expect(parseReleases({})).toEqual([]);
  });
});

describe('filtro de ruido al mostrar', () => {
  it('descarta demos y próximos sin fecha de tiendas', () => {
    const out = parseReleases([
      row({ title: 'Algo Demo', url: 'https://store.steampowered.com/app/7' }),
      row({ title: 'Futuro Sin Fecha', kind: 'upcoming', url: 'https://store.steampowered.com/app/8' }),
      row({ title: 'Futuro Con Fecha', kind: 'upcoming', release_date: '2026-12-02', url: 'https://store.steampowered.com/app/9' }),
    ]);
    expect(out.map((r) => r.title)).toEqual(['Futuro Con Fecha']);
  });
});

describe('data/upcoming.json', () => {
  const list = parseUpcomingList(upcomingJson);
  it('GTA VI salió el 19-nov-2026 (confirmado) y enlaza a PlayStation y Xbox', () => {
    const gta = list.find((r) => /grand theft auto vi/i.test(r.title));
    expect(gta).toMatchObject({ kind: 'new', releaseDate: '2026-11-19', confirmed: true, store: null });
    expect(releaseStatus(gta!, '2026-11-25')).toBe('Salió el 19 nov 2026');
    expect(gta!.links?.map((l) => l.label)).toEqual(['PlayStation Store', 'Xbox']);
    expect(gta!.links?.every((l) => l.url.startsWith('https://'))).toBe(true);
  });
  it('los enlaces inválidos se descartan', () => {
    const r = parseUpcomingList({ games: [{ title: 'X', links: [{ label: 'Ok', url: 'https://a.test' }, { label: 'Mal', url: 'javascript:x' }, { url: 'https://b.test' }] }] })[0];
    expect(r.links).toEqual([{ label: 'Ok', url: 'https://a.test' }]);
  });
  it('sale en Recién salidos (primero) y no en Próximos', () => {
    expect(dedupeNew([], list, '2026-11-26')[0].title).toMatch(/grand theft auto vi/i);
    expect(mergeUpcoming(list, []).some((r) => /grand theft auto vi/i.test(r.title))).toBe(false);
  });
  it('un «salido» manual caduca a los 45 días de su lanzamiento', () => {
    expect(dedupeNew([], list, '2027-01-02').some((r) => /grand theft auto vi/i.test(r.title))).toBe(true); // 44 días
    expect(dedupeNew([], list, '2027-01-04').some((r) => /grand theft auto vi/i.test(r.title))).toBe(false); // 46 días
  });
});

describe('releaseStatus', () => {
  const base = parseUpcomingList({ games: [{ title: 'X', releaseDate: '2026-12-01', confirmed: true }] })[0];
  it('una fecha sin confirmar nunca se presenta como segura', () => {
    const r = parseUpcomingList({ games: [{ title: 'Y', releaseDate: '2026-12-01', confirmed: false }] })[0];
    expect(releaseStatus(r, '2026-11-25')).toBe('Fecha anunciada: 1 dic 2026 (sin confirmar)');
  });
  it('futuro / pasado / sin fecha', () => {
    expect(releaseStatus(base, '2026-11-25')).toBe('Sale el 1 dic 2026');
    expect(releaseStatus(base, '2026-12-05')).toBe('Salió el 1 dic 2026');
    expect(releaseStatus({ ...base, releaseDate: null }, '2026-11-25')).toBe('Fecha por anunciar');
  });
});

describe('mergeUpcoming / dedupeNew', () => {
  const manual = parseUpcomingList({ games: [{ title: 'GTA VI', releaseDate: '2026-11-19' }, { title: 'Sin Fecha' }] });
  const stores = parseReleases([
    row({ title: 'gta vi', kind: 'upcoming', release_date: '2027-01-01' }),
    row({ title: 'Otro', kind: 'upcoming', release_date: '2026-12-01', url: 'https://store.steampowered.com/app/2' }),
    row({ title: 'Nuevo', kind: 'new', url: 'https://store.steampowered.com/app/3' }),
  ]);
  it('gana la manual, ordena por fecha y deja sin fecha al final', () => {
    expect(mergeUpcoming(manual, stores, '2026-11-01').map((r) => r.title)).toEqual(['GTA VI', 'Otro', 'Sin Fecha']);
  });
  it('lo que ya ha salido no es un próximo lanzamiento', () => {
    expect(mergeUpcoming(manual, stores, '2026-12-01').map((r) => r.title)).toEqual(['Sin Fecha']); // GTA VI ya salió según la lista manual, que manda
  });
  it('dedupeNew solo deja nuevos', () => {
    expect(dedupeNew(stores).map((r) => r.title)).toEqual(['Nuevo']);
  });
});
