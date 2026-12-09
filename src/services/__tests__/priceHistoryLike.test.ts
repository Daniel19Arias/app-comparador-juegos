import { describe, expect, it } from 'vitest';
import { likeWords } from '../priceHistory';

describe('likeWords', () => {
  it('corta las palabras con tilde para que ilike las encuentre', () => {
    expect(likeWords('Red Dead Redemption 2: Edición Definitiva')).toEqual(['red', 'dead', 'redemption', '2', 'edici', 'definitiva']);
  });
  it('quita símbolos', () => {
    expect(likeWords('EA SPORTS FC™ 26')).toEqual(['ea', 'sports', 'fc', '26']);
  });
});
