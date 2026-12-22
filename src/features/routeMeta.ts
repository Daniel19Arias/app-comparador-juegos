import { gameTitleTag } from './seo';
import { STORE_PAGES, isStorePageId } from './storePages';
import { titleForKey } from './staticGames';

export const SITE = 'https://app-comparador-juegos.vercel.app';
const STORES = 'Steam, Epic, GOG, Xbox, PlayStation y Nintendo';

export interface RouteMeta {
  title: string;
  description: string;
  canonical: string;
  /** Titular que ven los buscadores y los lectores de pantalla antes de que cargue la app. */
  h1: string;
  noindex?: boolean;
}

const PAGES: Record<string, { title: string; description: string; h1: string; noindex?: boolean }> = {
  '/novedades': { title: 'Novedades y próximos lanzamientos de videojuegos | Gangazo', description: 'Juegos recién salidos y próximos lanzamientos, con la fecha y las tiendas donde comprarlos.', h1: 'Novedades y próximos lanzamientos' },
  '/ofertas': { title: 'Mejores ofertas de videojuegos | Gangazo', description: `Las mayores rebajas del momento en ${STORES}.`, h1: 'Mejores ofertas' },
  '/gratis': { title: 'Juegos gratis y cómo canjearlos | Gangazo', description: 'Los juegos gratis de Epic y Amazon Prime ahora mismo y los pasos para reclamarlos y quedártelos.', h1: 'Juegos gratis y cómo canjearlos' },
  '/rebajas': { title: 'Rebajas de Steam: próximas fechas y ofertas del -50 % | Gangazo', description: 'Solo Steam: fechas oficiales de sus próximas rebajas y sus juegos con -50 % o más ahora mismo.', h1: 'Rebajas de Steam' },
  '/instalar': { title: 'Instalar Gangazo en iPhone y Android | Gangazo', description: 'Cómo añadir Gangazo a la pantalla de inicio en iPhone y Android, y dónde está el APK. No está en App Store ni Google Play.', h1: 'Instalar Gangazo' },
  '/metodo': { title: 'Cómo comprobamos los precios | Gangazo', description: 'De dónde salen los precios de Gangazo, qué descartamos, qué límites tienen y por qué nadie paga por aparecer.', h1: 'Cómo comprobamos los precios' },
  '/legal': { title: 'Aviso legal y privacidad | Gangazo', description: 'Qué datos guarda Gangazo, qué enlaces son de afiliado y cómo contactar.', h1: 'Aviso legal y privacidad' },
  '/ajustes': { title: 'Ajustes | Gangazo', description: 'País, avisos y datos de la aplicación.', h1: 'Ajustes', noindex: true },
  '/cuenta': { title: 'Cuenta | Gangazo', description: 'Cuenta opcional para sincronizar favoritos y avisos.', h1: 'Cuenta', noindex: true },
  '/comentarios': { title: 'Déjanos tu comentario | Gangazo', description: 'Cuéntanos un comentario, un error o una mejora.', h1: 'Déjanos tu comentario', noindex: true },
};

/** Metadatos de una ruta a partir de su dirección (se usa tanto en el HTML prerenderizado como en el navegador). */
export function metaForPath(pathname: string): RouteMeta {
  const path = pathname.replace(/\/+$/, '') || '/';
  if (path === '/') {
    return {
      title: `Gangazo: compara precios de videojuegos en ${STORES}`,
      description: 'Busca un videojuego y compara su precio en Steam, Epic Games, GOG, Xbox y PlayStation. Ofertas del momento, juegos gratis e historial de precios.',
      canonical: `${SITE}/`,
      h1: 'Gangazo: compara precios de videojuegos',
    };
  }
  if (path.startsWith('/juego/')) {
    let key = path.slice('/juego/'.length);
    try { key = decodeURIComponent(key); } catch { /* clave con % suelto: se usa tal cual */ }
    const title = titleForKey(key);
    if (title) {
      return {
        title: gameTitleTag(title, null),
        description: `Compara el precio de ${title} en ${STORES}, con historial de precios y mínimo histórico.`,
        canonical: `${SITE}/juego/${encodeURIComponent(key)}`,
        h1: title,
      };
    }
    return { title: 'Ficha de juego | Gangazo', description: `Precio de un juego en ${STORES}, con historial.`, canonical: `${SITE}/`, h1: 'Ficha de juego', noindex: true };
  }
  if (path.startsWith('/tienda/')) {
    const id = path.slice('/tienda/'.length);
    const st = isStorePageId(id) ? STORE_PAGES[id] : undefined;
    if (st) {
      return {
        title: `Ofertas de videojuegos en ${st.name} | Gangazo`,
        description: `${st.intro.split('. ')[0]}. Ofertas detectadas hoy y comparación con el resto de tiendas.`,
        canonical: `${SITE}${path}`,
        h1: `Ofertas en ${st.name}`,
      };
    }
    return { title: 'Tienda | Gangazo', description: `Compara el precio de un videojuego en ${STORES}.`, canonical: `${SITE}/`, h1: 'Tienda', noindex: true };
  }
  const page = PAGES[path];
  if (page) return { ...page, canonical: `${SITE}${path}` };
  return { title: 'Gangazo', description: `Compara el precio de un videojuego en ${STORES}.`, canonical: `${SITE}/`, h1: 'Gangazo' };
}
