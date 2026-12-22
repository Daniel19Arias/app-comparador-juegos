/** Dirección pública de la web: en nativo no hay `location`, así que se usa esta. */
export const PUBLIC_BASE_URL = 'https://app-comparador-juegos.vercel.app';

/** Repositorio público: ahí están las descargas (APK, IPA) y la guía de instalación. */
export const GITHUB_URL = 'https://github.com/Daniel19Arias/app-comparador-juegos';

/** Enlace directo a la ficha de un juego. `base` sin barra final. */
export function gameUrl(key: string, base: string = PUBLIC_BASE_URL): string {
  return `${base.replace(/\/+$/, '')}/juego/${encodeURIComponent(key)}`;
}

/** Texto corto para compartir: «Hades: 12,49 € en GOG» (o solo el título si no hay precio). */
export function shareText(title: string, priceText: string | null, storeName: string | null): string {
  return priceText && storeName ? `${title}: ${priceText} en ${storeName}` : title;
}

/** Mensaje para invitar a otros a probar la app («Compartir Gangazo» en Ajustes). */
export function appShareText(): string {
  return 'Estoy usando Gangazo para no pagar de más: compara el precio de un juego en Steam, Epic, GOG, Xbox, PlayStation y Nintendo, con historial y avisos de bajada. Gratis y sin anuncios.';
}

/** Mensaje completo: web para probarla al momento y GitHub para instalar la app (Android/iPhone). */
export function appShareMessage(): string {
  return `${appShareText()}\n\nPruébalo sin instalar: ${PUBLIC_BASE_URL}\nInstalar la app (Android y iPhone): ${PUBLIC_BASE_URL}/instalar`;
}
