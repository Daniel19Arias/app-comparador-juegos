export type StoreId =
  | 'steam' | 'epic' | 'gog' | 'playstation' | 'xbox' | 'nintendo'
  | 'instantgaming' | 'g2a';

export interface Offer {
  store: StoreId;
  gameTitle: string;
  storeGameId: string;
  price: number | null; // null = no disponible / gratis sin precio
  regularPrice?: number | null; // precio original sin descuento; null/ausente si la tienda no lo informa
  currency: string;
  url: string;
  imageUrl?: string;
  fetchedAt: string; // ISO
}

/** Contrato que implementa cada tienda. Añadir una tienda = un archivo nuevo + registrarla en index.ts */
export interface StoreAdapter {
  id: StoreId;
  name: string;
  search(query: string, country?: string, signal?: AbortSignal): Promise<Offer[]>;
}
