import { describe, it, expect } from 'vitest';
import { buildPack, dealIdea, packToMarkdown } from '../marketing';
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
});
