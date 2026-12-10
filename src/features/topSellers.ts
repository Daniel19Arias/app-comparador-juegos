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
 * { id, name, final_price (céntimos), currency, discount_percent, large_capsule_image }. Devuelve [] si no encaja.
 */
export function parseTopSellers(json: unknown, max = 10): TopSeller[] {
  if (!isObj(json) || !isObj(json.top_sellers) || !Array.isArray(json.top_sellers.items)) return [];
  const out: TopSeller[] = [];
  for (const it of json.top_sellers.items) {
    if (!isObj(it) || typeof it.name !== 'string' || !it.name.trim() || typeof it.id !== 'number') continue;
    const cents = typeof it.final_price === 'number' && it.final_price > 0 ? it.final_price : null;
    out.push({
      id: String(it.id),
      title: it.name.trim(),
      imageUrl: `https://cdn.cloudflare.steamstatic.com/steam/apps/${it.id}/header.jpg`,
      price: cents == null ? null : cents / 100,
      currency: typeof it.currency === 'string' ? it.currency : 'EUR',
      discountPct: typeof it.discount_percent === 'number' ? Math.round(it.discount_percent) : 0,
    });
    if (out.length >= max) break;
  }
  return out;
}
