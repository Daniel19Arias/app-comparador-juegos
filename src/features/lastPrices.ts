import type { FavoritesStorage } from './favorites';

/** Último mejor precio visto de cada favorito: se muestra si no hay conexión o la tienda falla. */
export const LAST_PRICES_KEY = 'lastprices.v1';
export const MAX_LAST_PRICES = 60;

export interface LastPrice { price: number; currency: string; store: string; saving: number | null; at: number; prev?: number }
export type LastPrices = Record<string, LastPrice>;

export function parseLastPrices(raw: string | null): LastPrices {
  if (!raw) return {};
  try {
    const data: unknown = JSON.parse(raw);
    if (!data || typeof data !== 'object' || Array.isArray(data)) return {};
    const out: LastPrices = {};
    for (const [k, v] of Object.entries(data as Record<string, unknown>)) {
      const p = v as Partial<LastPrice> | null;
      if (p && typeof p.price === 'number' && typeof p.currency === 'string' && typeof p.store === 'string' && typeof p.at === 'number') {
        out[k] = { price: p.price, currency: p.currency, store: p.store, saving: typeof p.saving === 'number' ? p.saving : null, at: p.at, ...(typeof p.prev === 'number' ? { prev: p.prev } : {}) };
      }
    }
    return out;
  } catch {
    return {};
  }
}

/** Guarda/actualiza un precio y conserva solo los `MAX_LAST_PRICES` más recientes. */
export function withLastPrice(all: LastPrices, key: string, p: LastPrice): LastPrices {
  // Si el precio cambió respecto al guardado (misma moneda), se recuerda el anterior para mostrar la bajada o subida.
  const old = all[key];
  const prev = old && old.currency === p.currency ? (old.price !== p.price ? old.price : old.prev) : undefined;
  const entries = Object.entries({ ...all, [key]: prev != null ? { ...p, prev } : p }).sort((a, b) => b[1].at - a[1].at).slice(0, MAX_LAST_PRICES);
  return Object.fromEntries(entries);
}

export async function loadLastPrices(storage: FavoritesStorage): Promise<LastPrices> {
  try { return parseLastPrices(await storage.getItem(LAST_PRICES_KEY)); } catch { return {}; }
}

export async function saveLastPrices(storage: FavoritesStorage, all: LastPrices): Promise<void> {
  try { await storage.setItem(LAST_PRICES_KEY, JSON.stringify(all)); } catch { /* sin guardar */ }
}

/** «hace 3 h», «hace 2 d»… para indicar la antigüedad del dato guardado. */
export function ageText(at: number, now = Date.now()): string {
  const m = Math.max(0, Math.round((now - at) / 60000));
  if (m < 60) return 'hace un momento';
  const h = Math.round(m / 60);
  return h < 48 ? `hace ${h} h` : `hace ${Math.round(h / 24)} d`;
}

/** Cambio respecto al precio anterior: «bajó 5,00 €» / «subió 2,00 €»; null si no hay cambio o dato. */
export function changeText(p: Pick<LastPrice, 'price' | 'currency' | 'prev'>, fmt: (n: number, c: string) => string): string | null {
  if (p.prev == null || p.prev === p.price) return null;
  const d = Math.abs(p.price - p.prev);
  return `${p.price < p.prev ? 'bajó' : 'subió'} ${fmt(d, p.currency)}`;
}

/** Cuántos favoritos han bajado de precio respecto a la vez anterior (misma moneda) y el ahorro total por moneda. */
export function dropsSummary(rows: { price: number; currency: string; prev?: number }[]): { count: number; text: string | null } {
  const drops = rows.filter((r) => r.prev != null && r.prev > r.price);
  if (drops.length === 0) return { count: 0, text: null };
  return { count: drops.length, text: drops.length === 1 ? 'Ha bajado 1 de tus juegos' : `Han bajado ${drops.length} de tus juegos` };
}
