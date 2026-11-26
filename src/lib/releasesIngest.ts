import { isReleaseNoise, parseGogCatalog, parseSteamDetailsDate, parseSteamFeatured, type ReleaseRow } from './releases';

export interface ReleasesIngestDeps {
  fetchFeatured: () => Promise<unknown>;
  /** Detalle de un app de Steam (para la fecha de los próximos lanzamientos). Puede lanzar: esa fecha queda en null. */
  fetchDetails: (id: string) => Promise<unknown>;
  /** Catálogo de GOG (opcional). Si falla, solo se registra: no impide guardar lo de Steam. */
  fetchGog?: () => Promise<unknown>;
  upsert: (rows: ReleaseRow[]) => Promise<void>;
  dryRun: boolean;
  now: Date;
  maxDetails?: number;
  delayMs?: number;
  log: (msg: string) => void;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * Descarga las listas de Steam, completa la fecha de los próximos y (salvo dry-run) hace upsert.
 * Un fallo de la lista principal se propaga (no se escribe nada); un fallo al pedir una fecha suelta no
 * rompe la ingesta: ese juego queda con fecha por anunciar.
 */
export async function runReleasesIngest(d: ReleasesIngestDeps): Promise<number> {
  const rows = parseSteamFeatured(await d.fetchFeatured(), d.now).filter((r) => !isReleaseNoise(r.title));
  let fetched = 0;
  for (const r of rows) {
    if (r.kind !== 'upcoming' || fetched >= (d.maxDetails ?? 20)) continue;
    fetched++;
    try {
      r.release_date = parseSteamDetailsDate(await d.fetchDetails(r.store_game_id), r.store_game_id);
    } catch (e) {
      d.log(`  fecha no disponible para ${r.title}: ${e instanceof Error ? e.message : String(e)}`);
    }
    if (d.delayMs) await sleep(d.delayMs);
  }
  // Un próximo sin fecha completa no aporta (casi siempre es relleno): solo se guardan los que tienen fecha.
  for (let i = rows.length - 1; i >= 0; i--) if (rows[i].kind === 'upcoming' && !rows[i].release_date) rows.splice(i, 1);
  if (d.fetchGog) {
    try {
      rows.push(...parseGogCatalog(await d.fetchGog(), d.now).filter((r) => !isReleaseNoise(r.title)));
    } catch (e) {
      d.log(`  GOG no disponible: ${e instanceof Error ? e.message : String(e)}`);
    }
  }
  for (const r of rows) d.log(`  ${d.dryRun ? '[dry-run] ' : ''}${r.store_id} | ${r.kind} | ${r.title} | ${r.release_date ?? 's/f'} | ${r.price ?? '-'} ${r.currency ?? ''}`);
  if (!d.dryRun && rows.length > 0) await d.upsert(rows);
  return rows.length;
}
