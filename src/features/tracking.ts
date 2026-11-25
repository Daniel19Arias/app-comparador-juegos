import type { FavoritesStorage } from './favorites';

export const TRACKING_KEY = 'tracking.v1';
export const MAX_TRACKED_LOCAL = 100;

/** Claves de juegos para los que este dispositivo ya pidió seguimiento (para no repetir la petición). */
export function parseRequested(raw: string | null): string[] {
  if (!raw) return [];
  try {
    const data: unknown = JSON.parse(raw);
    return Array.isArray(data) ? [...new Set(data.filter((k): k is string => typeof k === 'string' && k !== ''))].slice(0, MAX_TRACKED_LOCAL) : [];
  } catch {
    return [];
  }
}

export async function loadRequested(storage: FavoritesStorage): Promise<string[]> {
  try {
    return parseRequested(await storage.getItem(TRACKING_KEY));
  } catch {
    return [];
  }
}

export async function addRequested(storage: FavoritesStorage, key: string): Promise<void> {
  try {
    const list = parseRequested(await storage.getItem(TRACKING_KEY));
    if (!list.includes(key)) await storage.setItem(TRACKING_KEY, JSON.stringify([key, ...list].slice(0, MAX_TRACKED_LOCAL)));
  } catch {
    // sin almacenamiento: la petición ya se envió igualmente
  }
}
