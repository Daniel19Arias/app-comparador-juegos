import { compareGame } from './compare';
import type { GameResult } from './grouping';
import { findHits, type AlertHit, type PriceAlert } from '../features/alerts';

/** Comprueba las alertas buscando cada título (en paralelo). Nunca lanza: una búsqueda fallida no cuenta como cumplida. */
export async function checkAlerts(alerts: PriceAlert[], country: string, signal?: AbortSignal): Promise<AlertHit[]> {
  if (!alerts.length) return [];
  const settled = await Promise.allSettled(alerts.map((a) => compareGame(a.title, country, signal)));
  const games = new Map<string, GameResult>();
  settled.forEach((r, i) => {
    if (r.status !== 'fulfilled') return;
    const g = r.value.games.find((x) => x.key === alerts[i].key);
    if (g) games.set(alerts[i].key, g);
  });
  return findHits(alerts, games);
}
