import { describe, expect, it } from 'vitest';
import { matchesTerm, pickFeatured, reasonText, scoreRelease, type Profile } from '../featured';
import { addSearch, parseSearches } from '../searches';
import { parseUpcomingList, type Release } from '../releases';

const TODAY = '2026-11-26';
const rel = (o: Partial<Release> & { title: string }): Release => ({
  key: o.title, store: null, kind: 'new', releaseDate: null, confirmed: false, price: null, currency: null, discountPct: null, platforms: [], ...o,
});
const none: Profile = { favorites: [], alerts: [], searches: [] };
const gta = rel({ title: 'Grand Theft Auto VI', aliases: ['GTA', 'GTA 6'], hype: 100, releaseDate: '2026-11-19', confirmed: true });
const hades = rel({ title: 'Hades II', releaseDate: '2026-11-20', confirmed: true });
const celeste = rel({ title: 'Celeste 64', kind: 'upcoming', releaseDate: '2027-01-10', confirmed: true });

describe('matchesTerm', () => {
  it('encuentra por título, por alias y sin acentos ni mayúsculas', () => {
    expect(matchesTerm(gta, 'gta')).toBe(true);
    expect(matchesTerm(gta, 'GTA 6')).toBe(true);
    expect(matchesTerm(gta, 'grand theft')).toBe(true);
    expect(matchesTerm(hades, 'hádes')).toBe(true);
  });
  it('no confunde con otros juegos ni con términos vacíos', () => {
    expect(matchesTerm(hades, 'hades 3')).toBe(false);
    expect(matchesTerm(gta, 'a')).toBe(false);
    expect(matchesTerm(gta, '   ')).toBe(false);
  });
});

describe('juego destacado', () => {
  it('sin perfil gana el de más hype', () => {
    const f = pickFeatured([hades, gta, celeste], none, TODAY)!;
    expect(f.release.title).toBe('Grand Theft Auto VI');
    expect(f.reason).toBe('hype');
    expect(reasonText(f, none)).toBe('Destacado'); // es criterio editorial, no un dato
  });
  it('el hype de un juego ya salido se apaga y deja paso al siguiente', () => {
    const fable = rel({ title: 'Fable', kind: 'upcoming', releaseDate: '2027-02-23', confirmed: true, hype: 80 });
    expect(pickFeatured([gta, fable], none, '2026-11-20')!.release.title).toBe('Grand Theft Auto VI'); // recién salido
    expect(pickFeatured([gta, fable], none, '2026-12-06')!.release.title).toBe('Fable'); // 17 días después
    expect(scoreRelease(gta, none, '2026-12-30').score).toBeLessThan(scoreRelease(gta, none, '2026-11-20').score);
  });
  it('un favorito pesa más que el hype', () => {
    const f = pickFeatured([gta, hades], { ...none, favorites: ['Hades II'] }, TODAY)!;
    expect(f.release.title).toBe('Hades II');
    expect(f.reason).toBe('favorite');
  });
  it('favorito > aviso > búsqueda', () => {
    const a = scoreRelease(hades, { ...none, favorites: ['Hades'] }, TODAY).score;
    const b = scoreRelease(hades, { ...none, alerts: ['Hades'] }, TODAY).score;
    const c = scoreRelease(hades, { ...none, searches: ['hades'] }, TODAY).score;
    expect(a).toBeGreaterThan(b);
    expect(b).toBeGreaterThan(c);
  });
  it('la búsqueda por alias eleva a GTA y el motivo cita lo buscado', () => {
    const p = { ...none, searches: ['gta'] };
    const f = pickFeatured([hades, gta], p, TODAY)!;
    expect(f.reason).toBe('search');
    expect(reasonText(f, p)).toContain('«gta»');
  });
  it('lo reciente puntúa más que lo antiguo; sin candidatos devuelve null; es estable en empates', () => {
    const old = rel({ title: 'Viejo', releaseDate: '2026-01-01', confirmed: true });
    const fresh = rel({ title: 'Nuevo', releaseDate: '2026-11-25', confirmed: true });
    expect(pickFeatured([old, fresh], none, TODAY)!.release.title).toBe('Nuevo');
    expect(pickFeatured([], none, TODAY)).toBeNull();
    const a = rel({ title: 'A' }), b = rel({ title: 'B' });
    expect(pickFeatured([b, a], none, TODAY)!.release.title).toBe('A');
  });
});

describe('historial de búsquedas', () => {
  it('añade al principio, sin repetir y sustituye prefijos al teclear', () => {
    let l: string[] = [];
    for (const q of ['gt', 'gta', 'gta 6']) l = addSearch(l, q);
    expect(l).toEqual(['gta 6']);
    l = addSearch(l, 'Hades');
    l = addSearch(l, 'HADES ');
    expect(l).toEqual(['HADES', 'gta 6']);
    expect(addSearch(l, 'a')).toBe(l);
  });
  it('lee JSON dañado sin lanzar', () => {
    expect(parseSearches('{no')).toEqual([]);
    expect(parseSearches('["ok",3,"x"]')).toEqual(['ok']);
  });
});

describe('lista manual: hype y alias', () => {
  it('los lee y acota el hype a 0-100', () => {
    const [g] = parseUpcomingList({ games: [{ title: 'X', hype: 500, aliases: ['x1', 3] }] });
    expect(g.hype).toBe(100);
    expect(g.aliases).toEqual(['x1']);
  });
});
