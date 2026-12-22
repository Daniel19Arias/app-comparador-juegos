export interface TopSeller {
  id: string;
  title: string;
  imageUrl: string | null;
  /** Precio en unidades (no céntimos) o null si es gratis/no disponible. */
  price: number | null;
  currency: string;
  discountPct: number;
}

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

/**
 * Más vendidos de Steam: `featuredcategories.top_sellers.items[]`. Formato VERIFICADO con la red real (dic 2026):
 * { id, name, final_price (céntimos), currency, discount_percent, large_capsule_image }. Devuelve [] si no encaja. Incluye hardware: `fetchTopSellers` lo quita.
 */
/**
 * Portada de Steam. Los juegos nuevos (p. ej. EA SPORTS FC 27, Defilade) ya NO están en `/steam/apps/<id>/header.jpg`
 * (404): su imagen cuelga de una ruta con hash que solo da el propio feed en `header_image`. Se usa esa si es https de
 * Steam; si no, la ruta clásica (válida para los juegos antiguos).
 */
export function steamCover(id: number, headerImage: unknown): string {
  if (typeof headerImage === 'string') {
    try {
      const u = new URL(headerImage);
      if (u.protocol === 'https:' && /(^|\.)steamstatic\.com$/.test(u.hostname)) return u.toString();
    } catch { /* URL inválida: se usa la clásica */ }
  }
  return `https://cdn.cloudflare.steamstatic.com/steam/apps/${id}/header.jpg`;
}

export function parseTopSellers(json: unknown, max = 10): TopSeller[] {
  const seen = new Set<number>();
  if (!isObj(json) || !isObj(json.top_sellers) || !Array.isArray(json.top_sellers.items)) return [];
  const out: TopSeller[] = [];
  for (const it of json.top_sellers.items) {
    if (!isObj(it) || typeof it.name !== 'string' || !it.name.trim() || typeof it.id !== 'number') continue;
    // Solo apps (type 0): los paquetes llevan otro id y no se puede comprobar qué son. Steam repite filas (p. ej. Steam Deck).
    if ((typeof it.type === 'number' && it.type !== 0) || seen.has(it.id)) continue;
    seen.add(it.id);
    const cents = typeof it.final_price === 'number' && it.final_price > 0 ? it.final_price : null;
    out.push({
      id: String(it.id),
      title: it.name.trim(),
      imageUrl: steamCover(it.id, it.header_image),
      price: cents == null ? null : cents / 100,
      currency: typeof it.currency === 'string' ? it.currency : 'EUR',
      discountPct: typeof it.discount_percent === 'number' ? Math.round(it.discount_percent) : 0,
    });
    if (out.length >= max) break;
  }
  return out;
}

/** ¿`appdetails` dice que es un videojuego? (`hardware`, `dlc`, `music`, `software`… quedan fuera). */
export function isGameAppDetails(json: unknown, id: string): boolean {
  if (!isObj(json)) return false;
  const entry = json[id];
  return isObj(entry) && isObj(entry.data) && entry.data.type === 'game';
}
