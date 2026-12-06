/** Dirección pública de la web: en nativo no hay `location`, así que se usa esta. */
export const PUBLIC_BASE_URL = 'https://app-comparador-juegos.vercel.app';

/** Enlace directo a la ficha de un juego. `base` sin barra final. */
export function gameUrl(key: string, base: string = PUBLIC_BASE_URL): string {
  return `${base.replace(/\/+$/, '')}/juego/${encodeURIComponent(key)}`;
}

/** Texto corto para compartir: «Hades: 12,49 € en GOG» (o solo el título si no hay precio). */
export function shareText(title: string, priceText: string | null, storeName: string | null): string {
  return priceText && storeName ? `${title}: ${priceText} en ${storeName}` : title;
}
