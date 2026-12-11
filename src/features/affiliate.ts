/** Identificador de afiliado de Instant Gaming (público por naturaleza: va en el enlace). */
export const INSTANT_GAMING_REF = 'gamer-aa3b8d';

/** Enlace de búsqueda en Instant Gaming con el afiliado. Sin precios ni datos suyos: solo un acceso directo. */
export function instantGamingSearchUrl(title: string): string {
  const q = encodeURIComponent(title.trim());
  return `https://www.instant-gaming.com/es/busquedas/?q=${q}&igr=${INSTANT_GAMING_REF}`;
}
