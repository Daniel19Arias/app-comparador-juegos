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
