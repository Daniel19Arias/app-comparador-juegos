/** Pide a la CDN de la tienda una portada más pequeña (las originales pesan cientos de KB).
 *  Solo toca hosts conocidos y URLs sin parámetros; si no, devuelve la URL tal cual. */
export function sizedImage(url: string | undefined, width = 640): string | undefined {
  if (!url || url.includes('?')) return url;
  let host: string;
  try {
    host = new URL(url).hostname;
  } catch {
    return url;
  }
  if (/(^|\.)(epicgames\.com|unrealengine\.com)$/.test(host)) return `${url}?w=${width}&resize=1&quality=medium`;
  if (/(^|\.)s-microsoft\.com$/.test(host)) return `${url}?w=${width}&q=80`;
  return url;
}

/** Uso de la portada: miniatura de fila (~96 px), tarjeta (~270 px) o portada grande (~500 px). Cuenta con pantallas de densidad 2-3. */
export type CoverSize = 'sm' | 'md' | 'lg';

// Tamaños que cada CDN sirve de verdad, comprobados con portadas reales (22-dic-2026). Los originales de Epic pesan ~3 MB,
// los de GOG ~2 MB y los de PlayStation ~600 KB; con esto, una miniatura son 6-25 KB y una tarjeta 15-60 KB.
const EPIC_W: Record<CoverSize, number> = { sm: 640, md: 640, lg: 1280 }; // a 256 px sirve PNG (65 KB); a 640, AVIF (14 KB)
const XBOX_W: Record<CoverSize, number> = { sm: 256, md: 480, lg: 720 };
// La CDN de PlayStation redondea hacia arriba a sus propios anchos: 256 → 592 px, 360 → 764 px y desde 440 ya manda
// 1440 px (230-316 KB). Medido el 22-dic-2026.
const PS_W: Record<CoverSize, number> = { sm: 256, md: 360, lg: 1024 };
const GOG_SUFFIX: Record<CoverSize, string> = { sm: '_product_tile_256_2x.webp', md: '_product_card_v2_mobile_slider_639.jpg', lg: '_ggvgm_2x.jpg' };
const STEAM_FILE: Record<CoverSize, string> = { sm: 'header_292x136.jpg', md: 'header.jpg', lg: 'capsule_616x353.jpg' };

/** Parámetros con los que se pide una portada de Epic al tamaño `size`. */
/** En móvil la tarjeta del gratis se pide más pequeña (14 KB en vez de 45): a 640 px sigue viéndose nítida. */
export const PHONE_MAX = 600;
export const epicQuery = (size: CoverSize): string => `?w=${EPIC_W[size]}&resize=1&quality=medium`;

/**
 * Direcciones que hay que probar, por orden, para pintar una portada al tamaño `size`: primero la reducida y al final la
 * original, por si la CDN no tiene esa variante. De un host que no conocemos, solo la original.
 */
export function coverSources(url: string, size: CoverSize): string[] {
  let u: URL;
  try {
    u = new URL(url);
  } catch {
    return [url];
  }
  const { hostname: host, pathname: path } = u;
  const base = `${u.origin}${path}`;
  let small: string | null = null;
  if (/(^|\.)(epicgames\.com|unrealengine\.com)$/.test(host)) small = `${base}${epicQuery(size)}`;
  else if (/(^|\.)s-microsoft\.com$/.test(host)) small = `${base}?w=${XBOX_W[size]}&q=80`;
  else if (host === 'image.api.playstation.com') small = `${base}?w=${PS_W[size]}&thumb=false`;
  else if (/^images(-\d)?\.gog-statics\.com$/.test(host)) {
    // Solo la imagen original (`<hash>.png`): si ya trae un sufijo de tamaño, se respeta.
    if (/^\/[0-9a-f]{64}\.(png|jpe?g|webp)$/.test(path)) small = base.replace(/\.(png|jpe?g|webp)$/, GOG_SUFFIX[size]);
  } else if (/(^|\.)steamstatic\.com$/.test(host) && /^\/steam\/apps\/\d+\/header\.jpg$/.test(path)) small = base.replace(/header\.jpg$/, STEAM_FILE[size]);
  return small && small !== url ? [small, url] : [url];
}

/**
 * Juegos para los que Steam responde en la dirección clásica con un recuadro gris vacío (200, no 404), así que la portada «cargaba» y
 * nunca se buscaba la buena. Revisadas las 645 portadas de Steam del catálogo el 23-dic-2026: solo Battlefield 6.
 */
const GREY_STEAM_APPS = new Set(['2807960']);
export const isGreyCover = (uri: string): boolean => {
  const id = /\/steam\/apps\/(\d+)\/(?:header|capsule)[^/]*$/.exec(uri)?.[1];
  return id != null && GREY_STEAM_APPS.has(id);
};
