import type { StoreAdapter } from './types';

// TODO: implementar. Fuente sugerida: ver CLAUDE.md (sección "Fuentes de datos").
export const xbox: StoreAdapter = {
  id: 'xbox',
  name: 'Xbox',
  async search() {
    return [];
  },
};
