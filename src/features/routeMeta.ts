import { gameTitleTag } from './seo';
import { coverForKey } from './shareCover';
import { STORE_PAGES, isStorePageId } from './storePages';
import { titleForKey } from './staticGames';

export const SITE = 'https://app-comparador-juegos.vercel.app';
const STORES = 'Steam, Epic Games, GOG, Xbox, PlayStation y Nintendo';

export interface RouteMeta {
  title: string;
  description: string;
  canonical: string;
  /** Titular que ven los buscadores y los lectores de pantalla antes de que cargue la app. */
  h1: string;
  noindex?: boolean;
  /** Portada que sale al compartir la página; sin ella, la imagen general. */
  cover?: string;
}

/** Lo que enseña un buscador: títulos de 60 caracteres como mucho y descripciones de 120 a 160 (lo comprueba `routeMeta.test.ts`). */
const PAGES: Record<string, { title: string; description: string; h1: string; noindex?: boolean }> = {
  '/novedades': { title: 'Novedades y próximos lanzamientos de videojuegos | Gangazo', description: 'Juegos recién salidos y próximos lanzamientos, con su fecha y las tiendas donde comprarlos. Si una fecha no está confirmada, te lo decimos.', h1: 'Novedades y próximos lanzamientos' },
  '/ofertas': { title: 'Mejores ofertas de videojuegos | Gangazo', description: 'Rebajas de videojuegos en Steam, GOG, Xbox, PlayStation y Nintendo, con su precio y su descuento. Compara cada juego antes de comprar.', h1: 'Mejores ofertas' },
  '/gratis': { title: 'Juegos gratis y cómo canjearlos | Gangazo', description: 'Los juegos que regala Epic Games y los que se canjean con Amazon Prime, con los pasos para reclamarlos y quedártelos en tu cuenta.', h1: 'Juegos gratis y cómo canjearlos' },
  '/rebajas': { title: 'Rebajas de Steam: fechas y ofertas | Gangazo', description: 'Fechas oficiales de las próximas rebajas de Steam y juegos con un 50\u00A0% de descuento o más. Solo Steam: las demás tiendas están en Ofertas.', h1: 'Rebajas de Steam' },
  '/juegos': { title: 'Todos los juegos que seguimos, de la A a la Z | Gangazo', description: 'Lista de los juegos cuyo precio seguimos, ordenada por letra. Abre uno para comparar lo que cuesta en Steam, Epic Games, GOG, Xbox, PlayStation y Nintendo.', h1: 'Todos los juegos' },
  '/instalar': { title: 'Instalar la app en iPhone y Android | Gangazo', description: 'Añade Gangazo a la pantalla de inicio de tu iPhone o de tu Android desde el navegador, paso a paso. En Android también hay un APK.', h1: 'Instalar Gangazo' },
  '/metodo': { title: 'Cómo comprobamos los precios | Gangazo', description: 'De dónde salen los precios de Gangazo, cada cuánto los revisamos, qué ofertas descartamos y qué límites tienen. También, qué enlace es de afiliado.', h1: 'Cómo comprobamos los precios' },
  '/legal': { title: 'Aviso legal y privacidad | Gangazo', description: 'Qué datos guarda Gangazo y cuáles no, qué enlace es de afiliado y cómo contactar. Empieza con un resumen de cuatro frases.', h1: 'Aviso legal y privacidad' },
  '/ajustes': { title: 'Ajustes | Gangazo', description: 'Elige tu país, las tiendas que consultas, el aspecto de Gangazo y tus avisos. Aquí están también la ayuda, el aviso legal y el contacto.', h1: 'Ajustes', noindex: true },
  '/mis-listas': { title: 'Mis avisos y juegos | Gangazo', description: 'Tus avisos de precio y los juegos que ya tienes, en un solo sitio. Revisa qué regla tiene cada uno y quita los que ya no te hagan falta.', h1: 'Mis avisos y juegos', noindex: true },
  '/cuenta': { title: 'Cuenta | Gangazo', description: 'Cuenta opcional para tener tus favoritos y avisos en todos tus dispositivos. Gangazo funciona igual sin ella y puedes borrarla cuando quieras.', h1: 'Cuenta', noindex: true },
  '/comentarios': { title: 'Enviar comentarios | Gangazo', description: 'Cuéntanos qué te pasa o qué mejorarías: un comentario, un error o una idea. El correo es opcional, solo por si quieres que te respondamos.', h1: 'Enviar comentarios', noindex: true },
};

/** Descripción de la ficha de un juego. Con un título largo se acorta la segunda frase para no pasar de 160 caracteres. */
function gameDescription(title: string): string {
  const base = `Compara el precio de ${title} en ${STORES}.`;
  const full = `${base} Mira sus descuentos y su historial antes de comprar.`;
  return full.length <= 160 ? full : `${base} Mira su historial.`;
}

/** Metadatos de una ruta a partir de su dirección (se usa tanto en el HTML prerenderizado como en el navegador). */
export function metaForPath(pathname: string): RouteMeta {
  const path = pathname.replace(/\/+$/, '') || '/';
  if (path === '/') {
    return {
      title: 'Gangazo: compara precios de videojuegos',
      description: `Busca un videojuego y compara su precio en ${STORES}. Ofertas, juegos gratis e historial, sin cuenta ni anuncios.`,
      canonical: `${SITE}/`,
      h1: 'Gangazo: compara precios de videojuegos',
    };
  }
  if (path.startsWith('/juego/')) {
    let key = path.slice('/juego/'.length);
    try { key = decodeURIComponent(key); } catch { /* clave con % suelto: se usa tal cual */ }
    const title = titleForKey(key);
    if (title) {
      const cover = coverForKey(key);
      return {
        title: gameTitleTag(title, null),
        description: gameDescription(title),
        canonical: `${SITE}/juego/${encodeURIComponent(key)}`,
        h1: title,
        ...(cover && { cover }),
      };
    }
    return { title: 'Ficha de juego | Gangazo', description: `Compara el precio de un videojuego en ${STORES}, con sus descuentos y, si lo seguimos, su historial de precios.`, canonical: `${SITE}/`, h1: 'Ficha de juego', noindex: true };
  }
  if (path.startsWith('/tienda/')) {
    const id = path.slice('/tienda/'.length);
    const st = isStorePageId(id) ? STORE_PAGES[id] : undefined;
    if (st) {
      return {
        title: `Ofertas de videojuegos en ${st.name} | Gangazo`,
        description: st.description,
        canonical: `${SITE}${path}`,
        h1: `Ofertas de ${st.name}`,
      };
    }
    return { title: 'Tienda | Gangazo', description: `Tiendas que compara Gangazo: ${STORES}. Elige una para ver sus ofertas y cómo consultamos sus precios.`, canonical: `${SITE}/`, h1: 'Tienda', noindex: true };
  }
  const page = PAGES[path];
  if (page) return { ...page, canonical: `${SITE}${path}` };
  return { title: 'Página no encontrada | Gangazo', description: `Esta dirección no lleva a ninguna página. Desde el inicio puedes buscar un juego y comparar su precio en ${STORES}.`, canonical: `${SITE}/`, h1: 'No encontramos esta página' };
}
