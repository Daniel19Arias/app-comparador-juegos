import type { StoreId } from '../stores/types';
import { isStoreId } from './deals';

/** Un cambio de precio de una tienda (vista pública `price_history`). */
export interface HistoryPoint {
  store: StoreId;
  price: number;
  currency: string;
  at: number; // ms epoch
  title?: string; // game_title de la fila (para agrupar por juego)
}

export interface BestPoint {
  at: number;
  price: number;
}

export interface HistoryStats {
  current: number;
  lowest: number;
  lowestAt: number;
  highest: number;
}

function num(v: unknown): number | null {
  const n = typeof v === 'string' && v.trim() !== '' ? Number(v) : v;
  return typeof n === 'number' && Number.isFinite(n) ? n : null;
}

/**
 * Valida filas; descarta las inválidas y los puntos de Nintendo (su feed no es oficial y ya colocó un precio falso:
 * un punto erróneo en el historial marcaría un «mínimo histórico» falso). Devuelve [] si no es una lista. Orden cronológico.
 */
export function parseHistory(body: unknown): HistoryPoint[] {
  if (!Array.isArray(body)) return [];
  const out: HistoryPoint[] = [];
  for (const row of body) {
    if (!row || typeof row !== 'object') continue;
    const r = row as Record<string, unknown>;
    const price = num(r.price);
    const at = typeof r.valid_from === 'string' ? Date.parse(r.valid_from) : NaN;
    const currency = typeof r.currency === 'string' ? r.currency.trim().toUpperCase() : '';
    if (r.store === 'nintendo') continue;
    if (!isStoreId(r.store) || price == null || price < 0 || !Number.isFinite(at) || !/^[A-Z]{3}$/.test(currency)) continue;
    out.push({ store: r.store, price, currency, at, title: typeof r.game_title === 'string' ? r.game_title : undefined });
  }
  return out.sort((a, b) => a.at - b.at);
}

/**
 * Una tienda puede tener varias versiones del mismo juego (Xbox One y Series X|S, PS4 y PS5), cada una con su precio. Mezclarlas
 * inventaría bajadas y mínimos: se deja una por tienda, la de la oferta que se ve (`titles`) o, si no está, la del dato más reciente.
 */
export function oneVersionPerStore(points: HistoryPoint[], titles: Partial<Record<StoreId, string>> = {}): HistoryPoint[] {
  const version = (t: string) => t.trim().toLowerCase();
  const chosen = new Map<StoreId, { version: string; at: number; shown: boolean }>();
  for (const p of points) {
    if (p.title == null) continue;
    const v = version(p.title);
    const shown = v === version(titles[p.store] ?? '');
    const cur = chosen.get(p.store);
    if (!cur || (shown && !cur.shown) || (shown === cur.shown && p.at >= cur.at)) chosen.set(p.store, { version: v, at: p.at, shown });
  }
  return points.filter((p) => p.title == null || chosen.get(p.store)?.version === version(p.title));
}

/**
 * Añade al historial los precios que acabamos de ver en las tiendas (`now`), para que la gráfica y el mínimo incluyan
 * hoy (el historial guardado solo anota cambios y no todos los juegos se revisan cada día). Solo si ya hay historial,
 * en su misma moneda y sin Nintendo (su feed no es oficial, igual que en `parseHistory`). No escribe nada.
 */
export function withLivePrices(points: HistoryPoint[], offers: { store: StoreId; price: number | null; currency: string }[], now: number): HistoryPoint[] {
  const currency = historyCurrency(points);
  if (!currency) return points;
  const live: HistoryPoint[] = [];
  for (const o of offers) {
    if (o.store === 'nintendo' || o.price == null || o.price < 0 || o.currency !== currency) continue;
    live.push({ store: o.store, price: o.price, currency, at: now });
  }
  return live.length > 0 ? [...points, ...live] : points;
}

/** Moneda con más puntos (la del historial que se muestra). */
export function historyCurrency(points: HistoryPoint[]): string | null {
  const counts = new Map<string, number>();
  for (const p of points) counts.set(p.currency, (counts.get(p.currency) ?? 0) + 1);
  let best: string | null = null;
  let max = 0;
  for (const [c, n] of counts) if (n > max) { best = c; max = n; }
  return best;
}

/** Mejor precio entre tiendas a lo largo del tiempo: en cada cambio, el mínimo de los últimos precios por tienda. */
export function bestOverTime(points: HistoryPoint[], currency: string): BestPoint[] {
  const latest = new Map<StoreId, number>();
  const out: BestPoint[] = [];
  for (const p of points.filter((x) => x.currency === currency).sort((a, b) => a.at - b.at)) {
    latest.set(p.store, p.price);
    const price = Math.min(...latest.values());
    const last = out[out.length - 1];
    if (last && last.at === p.at) last.price = price;
    else if (!last || last.price !== price) out.push({ at: p.at, price });
  }
  return out;
}

/** Mínimo, máximo y precio actual del mejor precio; null si hay menos de 2 puntos (no hay historia que contar). */
export function historyStats(series: BestPoint[]): HistoryStats | null {
  if (series.length < 2) return null;
  let low = series[0];
  let high = series[0].price;
  for (const p of series) {
    if (p.price < low.price) low = p;
    if (p.price > high) high = p.price;
  }
  return { current: series[series.length - 1].price, lowest: low.price, lowestAt: low.at, highest: high };
}

/** Frase corta: "En su mínimo histórico" / "12,00 € por encima del mínimo". */
const DAY_MS = 86_400_000;

/**
 * Mínimo del mejor precio dentro de los últimos `days` días. Es una función en escalones: cuenta también
 * el precio que ya estaba vigente al empezar la ventana. null si la serie no llega a cubrirla (el juego es más reciente).
 */
export function lowestWithin(series: BestPoint[], days: number, now: number): { price: number; at: number } | null {
  if (series.length === 0) return null;
  const from = now - days * DAY_MS;
  if (series[0].at > from) return null; // sin datos de todo el periodo no se afirma nada
  let inForce = series[0];
  for (const p of series) if (p.at <= from) inForce = p;
  let low = { price: inForce.price, at: Math.max(inForce.at, from) };
  for (const p of series) if (p.at > from && p.price < low.price) low = { price: p.price, at: p.at };
  return low;
}

/** Cuántas veces ha bajado el mejor precio y a cuánto suele quedar en oferta (mediana de esos precios). null si nunca ha bajado. */
export function saleStats(series: BestPoint[]): { drops: number; typical: number } | null {
  const sales: number[] = [];
  for (let i = 1; i < series.length; i++) if (series[i].price < series[i - 1].price) sales.push(series[i].price);
  if (sales.length === 0) return null;
  const sorted = [...sales].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  const typical = sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
  return { drops: sales.length, typical };
}

export function historyVerdict(stats: HistoryStats): 'at-low' | 'above-low' {
  return stats.current <= stats.lowest ? 'at-low' : 'above-low';
}

/** Días de seguimiento a partir de los que un mínimo dice algo. Con menos no se pone la insignia ni se aconseja comprar. */
export const LOW_MIN_DAYS = 90;

/** Días enteros desde el primer precio registrado; null sin historial. */
export function trackedDays(series: BestPoint[], now: number): number | null {
  return series.length > 0 ? Math.max(0, Math.floor((now - series[0].at) / DAY_MS)) : null;
}

/** ¿El precio vivo iguala o mejora el mínimo registrado? Solo si hay historia y la moneda coincide. */
export function isHistoricLow(stats: HistoryStats | null, price: number | null, currency: string, historyCurrency: string | null): boolean {
  return stats != null && price != null && currency === historyCurrency && price <= stats.lowest;
}

/**
 * Claves de los juegos cuyo mejor precio vivo iguala el mínimo de su historial, con al menos `minDays` días de seguimiento.
 * `games`: clave (título normalizado) + mejor precio vivo; `normalize` iguala títulos entre tiendas.
 */
export function historicLowKeys(
  games: { key: string; price: number | null; currency: string }[],
  points: HistoryPoint[],
  normalize: (title: string) => string,
  minDays = LOW_MIN_DAYS,
  now = Date.now(),
): Set<string> {
  const byGame = new Map<string, HistoryPoint[]>();
  for (const p of points) {
    if (!p.title) continue;
    const k = normalize(p.title);
    const list = byGame.get(k);
    if (list) list.push(p);
    else byGame.set(k, [p]);
  }
  const out = new Set<string>();
  for (const g of games) {
    const pts = byGame.get(normalize(g.key));
    if (!pts) continue;
    const currency = historyCurrency(pts);
    if (!currency) continue;
    const series = bestOverTime(oneVersionPerStore(pts), currency);
    if ((trackedDays(series, now) ?? 0) >= minDays && isHistoricLow(historyStats(series), g.price, g.currency, currency)) out.add(g.key);
  }
  return out;
}

export interface StoreHistory { store: StoreId; current: number; lowest: number; drops: number }

/** Resumen por tienda (misma moneda): precio actual, mínimo y cuántas veces ha bajado. Solo tiendas con 2+ puntos, ordenadas por mínimo. */
export function storeHistory(points: HistoryPoint[], currency: string): StoreHistory[] {
  const by = new Map<StoreId, number[]>();
  for (const p of points.filter((x) => x.currency === currency).sort((a, b) => a.at - b.at)) {
    const list = by.get(p.store);
    if (list) list.push(p.price);
    else by.set(p.store, [p.price]);
  }
  const out: StoreHistory[] = [];
  for (const [store, prices] of by) {
    if (prices.length < 2) continue;
    let drops = 0;
    for (let i = 1; i < prices.length; i++) if (prices[i] < prices[i - 1]) drops++;
    out.push({ store, current: prices[prices.length - 1], lowest: Math.min(...prices), drops });
  }
  return out.sort((a, b) => a.lowest - b.lowest);
}
