import type { StoreAdapter } from './types';

// TODO: implementar. Fuente sugerida: ver CLAUDE.md (sección "Fuentes de datos").
export const epic: StoreAdapter = {
  id: 'epic',
  name: 'Epic Games',
  async search() {
    return [];
  },
};
