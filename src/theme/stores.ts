import type { StoreId } from '../stores/types';

export const STORE_NAMES: Record<StoreId, string> = {
  steam: 'Steam',
  epic: 'Epic Games',
  gog: 'GOG',
  playstation: 'PlayStation',
  xbox: 'Xbox',
  instantgaming: 'Instant Gaming',
  g2a: 'G2A',
};

/** Colores de marca: solo para la insignia de tienda. */
export const STORE_COLORS: Record<StoreId, string> = {
  steam: '#1B2838',
  epic: '#2A2A2A',
  gog: '#8A2BE2',
  playstation: '#0070D1',
  xbox: '#107C10',
  instantgaming: '#FF5400',
  g2a: '#F05F00',
};
