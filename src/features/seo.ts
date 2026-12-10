import type { Metadata } from 'expo-server';
import { normalizeTitle } from '../services/grouping';

/** Dirección pública de la web (canonical, Open Graph y sitemap). */
export const SITE_URL = 'https://app-comparador-juegos.vercel.app';

export const HOME_TITLE = 'Comparador de Juegos: compara precios en Steam, Epic, GOG, Xbox y PlayStation';
export const HOME_DESCRIPTION =
  'Busca un videojuego y compara su precio en Steam, Epic Games, GOG, Xbox y PlayStation. Ofertas del momento, juegos gratis e historial de precios.';

/**
 * Metadatos de una página para el HTML prerenderizado (`generateMetadata` de cada ruta, solo web con `output: "static"`):
 * título, descripción, canonical y Open Graph propios. Lo común (imagen og, twitter, iconos) está en app/+html.tsx.
 * Sin `path` no hay canonical ni og:url (la plantilla de las fichas no prerenderizadas sirve para cualquier clave).
 */
export function pageMetadata({ title, description, path, noindex }: { title: string; description: string; path?: string; noindex?: boolean }): Metadata {
  const url = path == null ? undefined : SITE_URL + path;
  return {
    title,
    description,
    ...(url ? { alternates: { canonical: url } } : {}),
    openGraph: { title, description, ...(url ? { url } : {}) },
    ...(noindex ? { robots: { index: false } } : {}),
  };
}

/** <title> de la pantalla de un juego: "Hades desde 12,99 € | Comparador de Juegos". Máx. ~60 caracteres de título de juego. */
export function gameTitleTag(title: string, bestPrice: string | null): string {
  const t = title.trim().slice(0, 60);
  return `${t}${bestPrice ? ` desde ${bestPrice}` : ''} | Comparador de Juegos`;
}

/** Descripción de la ficha de un juego para buscadores y previsualizaciones. */
export function gameDescription(title: string): string {
  return `Compara el precio de ${title.trim()} en Steam, Epic Games, GOG, Xbox y PlayStation, con historial de precios y mínimo histórico.`;
}

/**
 * Clave de cada juego seguido (la misma que usa la app en /juego/<clave>) → título legible (el primero de la lista).
 * Sirve para prerenderizar sus fichas (`generateStaticParams`), el sitemap y el título antes de consultar las tiendas.
 */
export function trackedGameTitles(titles: string[]): Map<string, string> {
  const m = new Map<string, string>();
  for (const t of titles) {
    const k = normalizeTitle(t);
    if (k && !m.has(k)) m.set(k, t.trim());
  }
  return m;
}
