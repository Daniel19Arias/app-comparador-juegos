import { describe, expect, it } from 'vitest';
import { instantGamingSearchUrl, INSTANT_GAMING_REF } from '../affiliate';

describe('instantGamingSearchUrl', () => {
  it('codifica el título y añade el afiliado', () => {
    const u = new URL(instantGamingSearchUrl(' Hades & Co '));
    expect(u.hostname).toBe('www.instant-gaming.com');
    expect(u.searchParams.get('q')).toBe('Hades & Co');
    expect(u.searchParams.get('igr')).toBe(INSTANT_GAMING_REF);
  });
});
