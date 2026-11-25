import type { GameResult } from '../services/grouping';
import type { FavoritesStorage } from './favorites';

/** Aviso de precio objetivo, guardado solo en este dispositivo. */
export interface PriceAlert {
  key: string;
  title: string;
  target: number;
  currency: string;
}

export interface AlertHit {
  alert: PriceAlert;
  price: number;
  store: string;
  url: string;
}

export const ALERTS_KEY = 'alerts.v1';
export const MAX_ALERTS = 20;

export function parseAlerts(raw: string | null): PriceAlert[] {
  if (!raw) return [];
  try {
    const data: unknown = JSON.parse(raw);
    if (!Array.isArray(data)) return [];
    const seen = new Set<string>();
    const out: PriceAlert[] = [];
    for (const item of data) {
      if (!item || typeof item !== 'object') continue;
      const { key, title, target, currency } = item as Record<string, unknown>;
      if (typeof key !== 'string' || !key || seen.has(key) || typeof title !== 'string') continue;
      if (typeof target !== 'number' || !Number.isFinite(target) || target <= 0) continue;
      if (typeof currency !== 'string' || !/^[A-Z]{3}$/.test(currency)) continue;
      seen.add(key);
      out.push({ key, title, target, currency });
    }
    return out.slice(0, MAX_ALERTS);
  } catch {
    return [];
  }
}

/** "19,99" o "19.99" -> 19.99; null si no es un importe positivo razonable. */
export function parseTarget(text: string): number | null {
  const n = Number(text.trim().replace(',', '.'));
  return Number.isFinite(n) && n > 0 && n < 10000 ? Math.round(n * 100) / 100 : null;
}

/** Crea o sustituye la alerta del mismo juego (la más reciente primero). */
export function upsertAlert(list: PriceAlert[], alert: PriceAlert): PriceAlert[] {
  return [alert, ...list.filter((a) => a.key !== alert.key)].slice(0, MAX_ALERTS);
}

export const removeAlert = (list: PriceAlert[], key: string): PriceAlert[] => list.filter((a) => a.key !== key);

/** Alertas cumplidas: el mejor precio actual (misma moneda) es igual o menor que el objetivo. */
export function findHits(alerts: PriceAlert[], games: Map<string, GameResult>): AlertHit[] {
  const hits: AlertHit[] = [];
  for (const alert of alerts) {
    const best = games.get(alert.key)?.best;
    if (best && best.price != null && best.currency === alert.currency && best.price <= alert.target) {
      hits.push({ alert, price: best.price, store: best.store, url: best.url });
    }
  }
  return hits;
}

export async function loadAlerts(storage: FavoritesStorage): Promise<PriceAlert[]> {
  try {
    return parseAlerts(await storage.getItem(ALERTS_KEY));
  } catch {
    return [];
  }
}

export async function saveAlerts(storage: FavoritesStorage, list: PriceAlert[]): Promise<boolean> {
  try {
    await storage.setItem(ALERTS_KEY, JSON.stringify(list));
    return true;
  } catch {
    return false;
  }
}
