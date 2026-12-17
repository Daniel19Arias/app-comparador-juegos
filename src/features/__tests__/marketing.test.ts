import { describe, it, expect } from 'vitest';
import { buildPack, dealIdea, knownMatcher, looksLikeDlc, packToMarkdown } from '../marketing';
import type { Deal } from '../deals';
import type { FreeGame } from '../freeGames';

const deal = (title: string, pct: number): Deal => ({ key: title, title, store: 'steam', price: 4.99, regularPrice: 49.9, discountPct: pct, currency: 'EUR', url: 'https://x.test' });
const NOW = Date.UTC(2026, 11, 16);
const free: FreeGame = { key: 'f', title: 'Juego Gratis', store: 'epic', url: 'https://x.test', endsAt: NOW + 2 * 86_400_000 };

describe('pack de marketing', () => {
  it('formatea precio en euros con coma y el descuento', () => {
    const i = dealIdea(deal('Hades', 90));
    expect(i.hook).toContain('4,99 €');
    expect(i.caption).toContain('−90 %');
  });
  it('mete los gratis primero, limita a 3 ofertas y no repite juego', () => {
    const deals = [deal('A', 30), deal('B', 80), deal('C', 60), deal('D', 70), deal('b', 99)];
    const p = buildPack(deals, [free], NOW);
    expect(p[0].kind).toBe('gratis');
    expect(p.filter((x) => x.kind === 'oferta')).toHaveLength(3);
    expect(new Set(p.map((x) => x.game.toLowerCase())).size).toBe(p.length);
    expect(p.filter((x) => x.kind === 'oferta')[0].game).toBe('b');
  });
  it('sin datos devuelve vacío y el markdown no falla', () => {
    expect(buildPack([], [], NOW)).toEqual([]);
    expect(packToMarkdown([], '2026-12-16')).toContain('2026-12-16');
  });
  it('detecta DLC por el título', () => {
    expect(looksLikeDlc("Fell Seal: Arbiter's Mark - Missions and Monsters")).toBe(true);
    expect(looksLikeDlc('Game Season Pass')).toBe(true);
    expect(looksLikeDlc('Dying Light')).toBe(false);
  });
  it('conocido = título de la lista o una edición suya', () => {
    const known = knownMatcher(['Dying Light', 'Hades']);
    expect(known('Dying Light: Enhanced Edition')).toBe(true);
    expect(known('dying light')).toBe(true);
    expect(known('Dying Lightning')).toBe(false);
    expect(known('Hades Quartet')).toBe(false);
    expect(known('Fell Seal')).toBe(false);
  });
  it('descarta DLC y desconocidos, y prioriza el mínimo del historial', () => {
    const deals = [deal('Hades', 50), deal('Dying Light', 90), deal('Hades Soundtrack DLC', 99), deal('Juego Raro', 95)];
    const known = knownMatcher(['Hades', 'Dying Light']);
    const p = buildPack(deals, [], NOW, { isKnown: known, lows: new Set(['hades']) });
    expect(p.map((x) => x.game)).toEqual(['Hades', 'Dying Light']);
    expect(p[0].atLow).toBe(true);
    expect(p[1].atLow).toBe(false);
  });
  it('respeta la cuarentena', () => {
    const p = buildPack([deal('Hades', 90), deal('Dying Light', 80)], [], NOW, { exclude: ['Hades'] });
    expect(p.map((x) => x.game)).toEqual(['Dying Light']);
  });
  it('no propone ofertas de Nintendo por encima del 80 % ni las marca como mínimo', () => {
    const nin = (t: string, pct: number): Deal => ({ ...deal(t, pct), store: 'nintendo' });
    const p = buildPack([nin('Hades', 91), nin('Dying Light', 60), deal('Frostpunk', 50)], [], NOW, { lows: new Set(['dying light', 'frostpunk']) });
    expect(p.map((x) => x.game).sort()).toEqual(['Dying Light', 'Frostpunk']);
    expect(p.find((x) => x.game === 'Dying Light')?.atLow).toBe(false);
    expect(p.find((x) => x.game === 'Frostpunk')?.atLow).toBe(true);
  });
  it('el clip recibe tienda, precio y portada para el zoom y el rótulo', () => {
    const d = { ...deal('Hades', 90), imageUrl: 'https://img.test/h.jpg' };
    expect(dealIdea(d)).toMatchObject({ store: 'Steam', priceText: '4,99 €', imageUrl: 'https://img.test/h.jpg' });
    expect(buildPack([], [{ ...free, imageUrl: 'https://img.test/f.jpg' }], NOW)[0]).toMatchObject({ priceText: 'GRATIS', imageUrl: 'https://img.test/f.jpg' });
  });
  it('las ideas salen para texto en pantalla, con locución y comprobaciones', () => {
    const i = dealIdea(deal('Hades', 90), true);
    expect(i.beats.length).toBeGreaterThanOrEqual(3);
    expect(i.beats[0].text).toContain('Hades');
    expect(i.voice).toContain('más bajo que hemos registrado');
    const md = packToMarkdown([i], '2026-12-17');
    expect(md).toContain('Texto en pantalla');
    expect(md).toContain('Locución (CapCut)');
    expect(md).not.toContain('dicho en cámara');
  });
});
