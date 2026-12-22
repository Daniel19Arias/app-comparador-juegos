import type { StoreId } from '../stores/types';

/** Tiendas con página propia (`/tienda/<id>`): las mismas que compara el buscador. */
export const STORE_PAGE_IDS: StoreId[] = ['steam', 'epic', 'gog', 'xbox', 'playstation', 'nintendo'];

export interface StorePage {
  /** Nombre que ve el lector («Epic Games»). */
  name: string;
  /** Qué vende la tienda y qué hay en su página (hechos generales, sin cifras que caduquen). */
  intro: string;
  /** Matiz honesto sobre nuestros datos de esa tienda. */
  note: string;
  /** Descripción para los buscadores (120-160 caracteres). */
  description: string;
}

/** Las listas salen de los precios guardados: ofertas vistas en las últimas 72 h. */
const LIST = 'Aquí ves las rebajas que hemos encontrado en los últimos días. Abre un juego para comparar su precio con el de las demás tiendas.';

export const STORE_PAGES: Partial<Record<StoreId, StorePage>> = {
  steam: {
    name: 'Steam',
    intro: `Steam vende juegos de PC. ${LIST}`,
    note: 'Las fechas de sus próximas rebajas, publicadas por Steam, están en «Rebajas de Steam».',
    description: 'Rebajas de juegos de PC en Steam, con su precio y su descuento. Compáralos con Epic Games, GOG, Xbox, PlayStation y Nintendo antes de comprar.',
  },
  epic: {
    name: 'Epic Games',
    intro: 'Epic Games vende juegos de PC y regala alguno cada semana. Lo que regala ahora está en «Juegos gratis».',
    note: 'No revisamos sus ofertas a diario, porque la tienda bloquea las comprobaciones automáticas: puede que aquí no salga ninguna. En la ficha de cada juego sí consultamos su precio en el momento.',
    description: 'Epic Games regala juegos de PC cada semana. Mira cómo canjearlos y consulta el precio de un juego junto al de Steam, GOG, Xbox, PlayStation y Nintendo.',
  },
  gog: {
    name: 'GOG',
    intro: `GOG vende juegos y packs para PC. ${LIST}`,
    note: 'De GOG sale también parte de los lanzamientos que ves en «Novedades».',
    description: 'Rebajas de juegos de PC en GOG, con su precio y su descuento. Compáralos con Steam, Epic Games, Xbox, PlayStation y Nintendo antes de comprar.',
  },
  xbox: {
    name: 'Xbox',
    intro: `La tienda de Xbox vende juegos de consola y de Windows. ${LIST}`,
    note: 'Su buscador encuentra los juegos por el principio del título. Si no sale el que buscas, escribe solo sus primeras palabras.',
    description: 'Rebajas de juegos de Xbox y Windows, con su precio y su descuento. Compáralos con Steam, Epic Games, GOG, PlayStation y Nintendo antes de comprar.',
  },
  playstation: {
    name: 'PlayStation',
    intro: `PlayStation Store vende juegos de PS4 y PS5, ediciones especiales y packs. ${LIST}`,
    note: 'Sony llama «Edición Definitiva» a lo que otras tiendas llaman «Ultimate». Cuando coinciden, las enseñamos juntas.',
    description: 'Rebajas de juegos de PS4 y PS5 en PlayStation Store, con su descuento. Compáralos con Steam, Epic Games, GOG, Xbox y Nintendo antes de comprar.',
  },
  nintendo: {
    name: 'Nintendo eShop',
    intro: `Nintendo eShop vende juegos de Nintendo Switch. ${LIST}`,
    note: 'Usamos su catálogo europeo en euros, así que solo sale con el país España. Enseñamos un descuento únicamente cuando la propia tienda lo confirma. Sus juegos gratuitos no aparecen.',
    description: 'Rebajas de juegos de Nintendo Switch en la eShop, con su descuento. Compáralos con Steam, Epic Games, GOG, Xbox y PlayStation antes de comprar.',
  },
};

export const isStorePageId = (v: string): v is StoreId => STORE_PAGE_IDS.includes(v as StoreId);
