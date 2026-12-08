import { describe, it, expect } from 'vitest';
import { STORE_KIND, STORE_KIND_LABEL, STORE_NAMES } from '../stores';

describe('tipo de tienda', () => {
  it('cada tienda tiene tipo y etiqueta', () => {
    for (const id of Object.keys(STORE_NAMES) as (keyof typeof STORE_NAMES)[]) {
      expect(STORE_KIND_LABEL[STORE_KIND[id]]).toBeTruthy();
    }
  });
  it('las tiendas activas son oficiales y la reventa de claves queda marcada aparte', () => {
    for (const id of ['steam', 'epic', 'gog', 'xbox'] as const) expect(STORE_KIND[id]).toBe('official');
    expect(STORE_KIND.instantgaming).toBe('keys');
    expect(STORE_KIND.g2a).toBe('keys');
  });
});
