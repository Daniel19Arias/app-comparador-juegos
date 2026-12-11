import { describe, it, expect } from 'vitest';
import { pickCover } from '../coverLookup';

const json = { items: [{ id: 1, name: 'Hades II' }, { id: 1145360, name: 'Hades' }] };
describe('pickCover', () => {
  it('elige el título que coincide', () => {
    expect(pickCover(json, 'Hades')).toContain('/apps/1145360/');
  });
  it('null si nada coincide o la forma es inválida', () => {
    expect(pickCover(json, 'Celeste')).toBeNull();
    expect(pickCover({}, 'Hades')).toBeNull();
  });
});
