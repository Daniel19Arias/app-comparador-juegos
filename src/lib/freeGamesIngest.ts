import { buildFreeGameRow, parseEpicFreeGames, type FreeGameRow } from './freeGames';

export interface FreeIngestDeps {
  fetchJson: () => Promise<unknown>;
  upsert: (rows: FreeGameRow[]) => Promise<void>;
  dryRun: boolean;
  now: Date;
  log: (msg: string) => void;
}

/**
 * Descarga, parsea y (salvo dry-run) hace upsert. Devuelve cuántos juegos gratis hay.
 * Los errores de red/formato se propagan: nunca se escribe ni se borra nada si algo falla.
 * Con 0 juegos no se llama a upsert (puede no haber ninguno; lo ya guardado caduca solo por last_seen_at/ends_at).
 */
export async function runFreeIngest({ fetchJson, upsert, dryRun, now, log }: FreeIngestDeps): Promise<number> {
  const games = parseEpicFreeGames(await fetchJson(), now);
  const rows = games.map((g) => buildFreeGameRow(g, now.toISOString()));
  for (const r of rows) log(`  ${dryRun ? '[dry-run] ' : ''}${r.store_id} | ${r.title} | hasta ${r.ends_at ?? '?'} | ${r.regular_price != null ? `habitual ${r.regular_price} ${r.currency}` : 'sin precio habitual'} | ${r.url}`);
  if (!dryRun && rows.length > 0) await upsert(rows);
  return rows.length;
}
