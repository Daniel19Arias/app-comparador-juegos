import type { StoreAdapter } from './types';

// TODO: implementar. Fuente sugerida: ver CLAUDE.md (sección "Fuentes de datos").
export const playstation: StoreAdapter = {
  id: 'playstation',
  name: 'PlayStation',
  async search() {
    return [];
  },
};
