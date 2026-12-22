import { compareGame } from './compare';
import { findGameForKey, type GameResult } from './grouping';
import { fetchHistoricLows } from './priceHistory';
import { alertKind, findHits, type AlertHit, type PriceAlert } from '../features/alerts';

/** Comprueba las alertas buscando cada título (en paralelo). Nunca lanza: una búsqueda fallida no cuenta como cumplida. */
export async function checkAlerts(alerts: PriceAlert[], country: string, signal?: AbortSignal): Promise<AlertHit[]> {
  if (!alerts.length) return [];
  const settled = await Promise.allSettled(alerts.map((a) => compareGame(a.title, country, signal)));
  const games = new Map<string, GameResult>();
  settled.forEach((r, i) => {
    if (r.status !== 'fulfilled') return;
    const g = findGameForKey(r.value.games, alerts[i].key);
    if (g) games.set(alerts[i].key, g);
  });
  // El historial solo se pide si hay avisos de mínimo con precio vivo. Quien lo pide quiere saberlo aunque el seguimiento sea corto.
  const lowGames = alerts.filter((a) => alertKind(a) === 'low').map((a) => games.get(a.key)).filter((g): g is GameResult => !!g);
  const lows = lowGames.length ? await fetchHistoricLows(lowGames, country, signal, undefined, 0) : new Set<string>();
  return findHits(alerts, games, lows);
}
