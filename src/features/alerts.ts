import { sameGame } from '../services/grouping';
import type { GameResult } from '../services/grouping';
import type { FavoritesStorage } from './favorites';

export type AlertKind = 'price' | 'low' | 'discount';

/**
 * Aviso guardado solo en este dispositivo. `kind` ausente = 'price' (avisos antiguos).
 * 'low' y 'discount' guardan en `target` el precio de referencia al crearlo (solo informativo).
 */
export interface PriceAlert {
  key: string;
  title: string;
  target: number;
  currency: string;
  kind?: AlertKind;
  /** Solo 'discount': descuento mínimo (%) sobre el precio normal. */
  pct?: number;
}

export const alertKind = (a: PriceAlert): AlertKind => a.kind ?? 'price';

/** Regla en forma nominal: "10,00 € o menos", "mínimo histórico", "20 % de descuento o más". */
export function ruleText(a: PriceAlert, money: (n: number, c: string) => string): string {
  const k = alertKind(a);
  if (k === 'low') return 'mínimo histórico';
  if (k === 'discount') return `${a.pct} % de descuento o más`;
  return `${money(a.target, a.currency)} o menos`;
}

/** Descuento mínimo aceptado: entero 5-95. */
export function parsePct(text: string): number | null {
  const n = Number(text.trim().replace(',', '.').replace('%', ''));
  return Number.isFinite(n) && n >= 5 && n <= 95 ? Math.round(n) : null;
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
      const { key, title, target, currency, kind, pct } = item as Record<string, unknown>;
      if (typeof key !== 'string' || !key || seen.has(key) || typeof title !== 'string') continue;
      if (typeof target !== 'number' || !Number.isFinite(target) || target <= 0) continue;
      if (typeof currency !== 'string' || !/^[A-Z]{3}$/.test(currency)) continue;
      const k = kind === 'low' || kind === 'discount' ? kind : null;
      if (k === 'discount' && (typeof pct !== 'number' || parsePct(String(pct)) !== pct)) continue;
      seen.add(key);
      out.push({ key, title, target, currency, ...(k ? { kind: k } : {}), ...(k === 'discount' ? { pct: pct as number } : {}) });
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
  return [alert, ...list.filter((a) => !sameGame(a.key, alert.key))].slice(0, MAX_ALERTS);
}

export const removeAlert = (list: PriceAlert[], key: string): PriceAlert[] => list.filter((a) => !sameGame(a.key, key));

/**
 * Alertas cumplidas según su regla. `lows`: claves cuyo mejor precio vivo iguala el mínimo del historial
 * (solo hace falta para avisos 'low'). Sin precio o con otra moneda no hay aviso.
 */
export function findHits(alerts: PriceAlert[], games: Map<string, GameResult>, lows: Set<string> = new Set()): AlertHit[] {
  const hits: AlertHit[] = [];
  for (const alert of alerts) {
    const best = games.get(alert.key)?.best;
    if (!best || best.price == null || best.currency !== alert.currency) continue;
    const kind = alertKind(alert);
    let ok = false;
    if (kind === 'price') ok = best.price <= alert.target;
    else if (kind === 'low') ok = lows.has(alert.key);
    else if (best.regularPrice != null && best.regularPrice > 0) ok = ((best.regularPrice - best.price) / best.regularPrice) * 100 >= (alert.pct ?? 101);
    if (ok) hits.push({ alert, price: best.price, store: best.store, url: best.url });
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

/** Objetivos de un toque para el aviso de precio: 20 % y 35 % por debajo del actual, a céntimos redondos (nunca por debajo de 0,5). */
export function suggestTargets(price: number): number[] {
  return [0.8, 0.65].map((f) => Math.max(0.5, Math.floor(price * f * 100) / 100)).filter((t, i, a) => t < price && a.indexOf(t) === i);
}
