import type { StoreId } from '../stores/types';

export const STORE_NAMES: Record<StoreId, string> = {
  steam: 'Steam',
  epic: 'Epic Games',
  gog: 'GOG',
  playstation: 'PlayStation',
  xbox: 'Xbox',
  nintendo: 'Nintendo',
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
  nintendo: '#E4000F',
  instantgaming: '#E8743A',
  g2a: '#E8743A',
};

/** Tienda oficial (la propia plataforma o su escaparate) frente a reventa de claves de terceros. */
export type StoreKind = 'official' | 'keys';

export const STORE_KIND: Record<StoreId, StoreKind> = {
  steam: 'official',
  epic: 'official',
  gog: 'official',
  playstation: 'official',
  xbox: 'official',
  nintendo: 'official',
  instantgaming: 'keys',
  g2a: 'keys',
};

export const STORE_KIND_LABEL: Record<StoreKind, string> = {
  official: 'Tienda oficial',
  keys: 'Reventa de claves',
};
