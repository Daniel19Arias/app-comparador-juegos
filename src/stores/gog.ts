import type { StoreAdapter } from './types';

// TODO: implementar. Fuente sugerida: ver CLAUDE.md (sección "Fuentes de datos").
export const gog: StoreAdapter = {
  id: 'gog',
  name: 'GOG',
  async search() {
    return [];
  },
};
