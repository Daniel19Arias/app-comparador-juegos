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

/** Colores de marca, ajustados para verse sobre fondo claro y oscuro: solo la barra fina de cada fila. */
export const STORE_COLORS: Record<StoreId, string> = {
  steam: '#4A9BD1',
  epic: '#8C93A3',
  gog: '#A855E0',
  playstation: '#2F7FD6',
  xbox: '#2FA82F',
  instantgaming: '#E8743A',
  g2a: '#E8743A',
};
