import { describe, expect, it } from 'vitest';
import { madrid } from './_madrid';
import { endingSoonLabel, homeStats } from '../homeStats';
import type { Deal } from '../deals';
import type { FreeGame } from '../freeGames';

const deal = (discountPct: number): Deal => ({ key: String(discountPct), title: 't' + discountPct, store: 'steam', price: 1, regularPrice: 2, discountPct, currency: 'EUR', url: 'https://x.y' });
const free = (endsAt: number | null): FreeGame => ({ key: String(endsAt), title: 'g', store: 'epic', url: 'https://x.y', endsAt });
const NOW = madrid(2026, 11, 21, 12, 0);
const H = 3_600_000;

describe('homeStats', () => {
  it('sin datos no devuelve nada', () => {
    expect(homeStats(null, [], NOW)).toEqual([]);
    expect(homeStats([], [], NOW)).toEqual([]);
  });
  it('cuenta ofertas, 50 % o más y mayor descuento con datos reales', () => {
    const s = homeStats([deal(30), deal(60), deal(90)], [], NOW);
    expect(s.map((x) => x.value)).toEqual(['3', '2', '-90%']);
  });
  it('gratis y los que terminan hoy o mañana (máx. 4 cifras)', () => {
    const s = homeStats([deal(30)], [free(NOW + 2 * H), free(NOW + 5 * 24 * H), free(null)], NOW);
    expect(s.length).toBe(4);
    expect(s[3]).toEqual({ label: 'Terminan hoy o mañana', value: '1', hot: true });
  });
  it('etiqueta de urgencia', () => {
    expect(endingSoonLabel(NOW + H, NOW)).toBe('Termina hoy');
    expect(endingSoonLabel(NOW + 24 * H, NOW)).toBe('Termina mañana');
    expect(endingSoonLabel(NOW + 3 * 24 * H, NOW)).toBeNull();
    expect(endingSoonLabel(null, NOW)).toBeNull();
  });
});
