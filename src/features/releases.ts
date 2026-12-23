import type { Favorite } from './favorites';
import type { StoreId } from '../stores/types';
import { normalizeTitle } from '../services/grouping';
import { isHttpUrl, isStoreId } from './deals';
import { isReleaseNoise } from '../lib/releases';

export interface Release {
  key: string;
  title: string;
  store: StoreId | null; // null = lista manual (sin tienda)
  url?: string;
  imageUrl?: string;
  kind: 'new' | 'upcoming';
  releaseDate: string | null; // AAAA-MM-DD
  confirmed: boolean; // la fecha es oficial
  price: number | null;
  currency: string | null;
  discountPct: number | null;
  platforms: string[];
  note?: string;
  links?: { label: string; url: string }[]; // varias tiendas (lista manual)
  aliases?: string[]; // otros nombres con los que lo busca la gente (lista manual)
  hype?: number; // 0-100, criterio editorial (lista manual); no es una medida real
}

const isDate = (v: unknown): v is string => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && Number.isFinite(Date.parse(v));
const num = (v: unknown): number | null => {
  const n = typeof v === 'string' && v.trim() !== '' ? Number(v) : v;
  return typeof n === 'number' && Number.isFinite(n) ? n : null;
};

/** Valida una fila de la vista `current_releases`; null si no sirve. */
export function parseRelease(row: unknown): Release | null {
  if (!row || typeof row !== 'object') return null;
  const r = row as Record<string, unknown>;
  const title = typeof r.title === 'string' ? r.title.trim() : '';
  if (!title || !isStoreId(r.store) || !isHttpUrl(r.url) || (r.kind !== 'new' && r.kind !== 'upcoming')) return null;
  if (isReleaseNoise(title)) return null;
  if (r.kind === 'upcoming' && !isDate(r.release_date)) return null; // próximo sin fecha: relleno
  const price = num(r.price);
  const currency = typeof r.currency === 'string' && /^[A-Z]{3}$/.test(r.currency) ? r.currency : null;
  return {
    key: `${r.store}|${r.kind}|${normalizeTitle(title)}`,
    title,
    store: r.store,
    url: r.url,
    imageUrl: isHttpUrl(r.image_url) ? r.image_url : undefined,
    kind: r.kind,
    releaseDate: isDate(r.release_date) ? r.release_date : null,
    confirmed: isDate(r.release_date),
    price: price != null && price > 0 && currency ? price : null,
    currency: price != null && price > 0 ? currency : null,
    discountPct: num(r.discount_pct),
    platforms: [],
  };
}

export function parseReleases(body: unknown): Release[] {
  if (!Array.isArray(body)) return [];
  const seen = new Set<string>();
  const out: Release[] = [];
  for (const row of body) {
    const r = parseRelease(row);
    if (!r || seen.has(r.key)) continue;
    seen.add(r.key);
    out.push(r);
  }
  return out;
}

/** Enlaces de tienda de una entrada manual: [{ label, url }] con url http(s); descarta lo inválido. */
function parseLinks(v: unknown): { label: string; url: string }[] | undefined {
  if (!Array.isArray(v)) return undefined;
  const out = v.flatMap((l) => {
    const o = l && typeof l === 'object' ? (l as Record<string, unknown>) : {};
    const label = typeof o.label === 'string' ? o.label.trim() : '';
    return label && isHttpUrl(o.url) ? [{ label, url: o.url as string }] : [];
  });
  return out.length ? out : undefined;
}

/** Valida data/upcoming.json ({ games: [...] }); ignora entradas inválidas. */
export function parseUpcomingList(json: unknown): Release[] {
  const list = typeof json === 'object' && json !== null ? (json as { games?: unknown }).games : undefined;
  if (!Array.isArray(list)) return [];
  const out: Release[] = [];
  for (const g of list) {
    if (!g || typeof g !== 'object') continue;
    const r = g as Record<string, unknown>;
    const title = typeof r.title === 'string' ? r.title.trim() : '';
    if (!title) continue;
    out.push({
      key: `manual|${r.kind === 'new' ? 'new' : 'upcoming'}|${normalizeTitle(title)}`,
      title,
      store: null,
      url: isHttpUrl(r.url) ? r.url : undefined,
      kind: r.kind === 'new' ? 'new' : 'upcoming',
      releaseDate: isDate(r.releaseDate) ? r.releaseDate : null,
      confirmed: r.confirmed === true && isDate(r.releaseDate),
      price: null,
      currency: null,
      discountPct: null,
      platforms: Array.isArray(r.platforms) ? r.platforms.filter((p): p is string => typeof p === 'string' && p.trim() !== '') : [],
      note: typeof r.note === 'string' && r.note.trim() ? r.note.trim() : undefined,
      links: parseLinks(r.links),
      aliases: Array.isArray(r.aliases) ? r.aliases.filter((a): a is string => typeof a === 'string' && a.trim() !== '') : undefined,
      hype: typeof r.hype === 'number' && Number.isFinite(r.hype) ? Math.max(0, Math.min(100, r.hype)) : undefined,
      imageUrl: isHttpUrl(r.imageUrl) ? r.imageUrl : undefined,
    });
  }
  return out;
}

/**
 * Próximos: lista manual + los de tiendas, sin repetir título (gana la manual); con fecha primero y por fecha. Los que ya han
 * salido (la base tarda en pasarlos a «nuevos») no son próximos: fuera.
 */
export function mergeUpcoming(manualAll: Release[], fromStores: Release[], today: string = new Date().toISOString().slice(0, 10)): Release[] {
  const pending = (r: Release) => r.kind === 'upcoming' && (!r.releaseDate || r.releaseDate > today);
  const manual = manualAll.filter(pending);
  const seen = new Set(manualAll.map((r) => normalizeTitle(r.title))); // un juego manual ya salido tampoco vuelve como próximo
  const merged = [...manual];
  for (const r of fromStores) {
    if (!pending(r)) continue;
    const k = normalizeTitle(r.title);
    if (seen.has(k)) continue;
    seen.add(k);
    merged.push(r);
  }
  return merged.sort((a, b) => {
    if (a.releaseDate && b.releaseDate) return a.releaseDate.localeCompare(b.releaseDate);
    if (a.releaseDate) return -1;
    if (b.releaseDate) return 1;
    return a.title.localeCompare(b.title);
  });
}

/** Un «salido» de la lista manual deja de mostrarse pasados estos días desde su lanzamiento. */
export const MANUAL_NEW_DAYS = 45;

/** Recién salidos: primero los de la lista manual (p. ej. solo consola), luego los de tiendas; sin repetir título. */
export function dedupeNew(fromStores: Release[], manual: Release[] = [], today: string = new Date().toISOString().slice(0, 10)): Release[] {
  const seen = new Set<string>();
  const fresh = (r: Release) => !r.releaseDate || (Date.parse(`${today}T00:00:00Z`) - Date.parse(`${r.releaseDate}T00:00:00Z`)) / 86_400_000 <= MANUAL_NEW_DAYS;
  return [...manual.filter((r) => r.kind === 'new' && fresh(r)), ...fromStores].filter((r) => {
    if (r.kind !== 'new') return false;
    const k = normalizeTitle(r.title);
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

export function formatReleaseDate(date: string): string {
  return new Date(`${date}T00:00:00Z`).toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
}

/** Texto de fecha honesto: una fecha sin confirmar nunca se presenta como segura. */
export function releaseStatus(r: Release, today: string = new Date().toISOString().slice(0, 10)): string {
  if (!r.releaseDate) return r.kind === 'new' ? 'Ya disponible' : 'Fecha por anunciar';
  const d = formatReleaseDate(r.releaseDate);
  if (!r.confirmed) return `Fecha anunciada: ${d} (sin confirmar)`;
  return r.releaseDate > today ? `Sale el ${d}` : `Salió el ${d}`;
}

/** Un lanzamiento como favorito: así se sigue desde Novedades y se avisa cuando sale (`launchedFavorites`). */
export const releaseFavorite = (r: Release): Favorite => ({ key: normalizeTitle(r.title), title: r.title, ...(r.imageUrl ? { imageUrl: r.imageUrl } : {}) });
