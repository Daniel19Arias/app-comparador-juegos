import type { StoreId } from '../stores/types';

/** Tiendas con página propia (`/tienda/<id>`): las mismas que compara el buscador. */
export const STORE_PAGE_IDS: StoreId[] = ['steam', 'epic', 'gog', 'xbox', 'playstation', 'nintendo'];

export interface StorePage {
  /** Nombre que ve el lector («Epic Games»). */
  name: string;
  /** Qué es la tienda y qué ofrece (hechos generales, sin cifras que caduquen). */
  intro: string;
  /** Matiz honesto sobre nuestros datos de esa tienda. */
  note: string;
}

export const STORE_PAGES: Partial<Record<StoreId, StorePage>> = {
  steam: {
    name: 'Steam',
    intro: 'Steam es la mayor tienda de juegos de PC. Aquí ves las ofertas de Steam que hemos detectado y puedes comparar cualquier juego con Epic, GOG y el resto de tiendas.',
    note: 'Las rebajas grandes de Steam (invierno, primavera, verano y otoño) están en el calendario del inicio.',
  },
  epic: {
    name: 'Epic Games',
    intro: 'La Epic Games Store regala juegos de PC cada semana y suele rebajar con cupones en sus campañas. Aquí ves las ofertas de Epic que hemos detectado.',
    note: 'Los juegos gratis de Epic salen en «Gratis esta semana», en el inicio.',
  },
  gog: {
    name: 'GOG',
    intro: 'GOG vende juegos de PC sin protección DRM: lo que compras es tuyo y lo puedes instalar sin cliente. Aquí ves las ofertas de GOG que hemos detectado.',
    note: 'GOG también aporta lanzamientos a la pantalla de Novedades.',
  },
  xbox: {
    name: 'Xbox',
    intro: 'La tienda de Xbox (Microsoft Store) vende juegos de Xbox y de PC, y muchos entran en Game Pass. Aquí ves las ofertas de Xbox que hemos detectado.',
    note: 'El buscador de Xbox encuentra mejor por el principio del título; si no sale un juego, prueba con las primeras palabras.',
  },
  playstation: {
    name: 'PlayStation',
    intro: 'PlayStation Store vende juegos de PS4 y PS5, ediciones y packs. Aquí ves las ofertas de PlayStation que hemos detectado.',
    note: 'Sony llama «Edición Definitiva» a lo que otras tiendas llaman Ultimate; las unimos cuando coinciden.',
  },
  nintendo: {
    name: 'Nintendo eShop',
    intro: 'La Nintendo eShop vende juegos de Nintendo Switch. Aquí ves las ofertas de la eShop europea que hemos detectado.',
    note: 'Usamos el catálogo europeo en euros, así que solo se consulta con el país España. No es un feed oficial de Nintendo y descartamos los descuentos que parecen errores.',
  },
};

export const isStorePageId = (v: string): v is StoreId => STORE_PAGE_IDS.includes(v as StoreId);
