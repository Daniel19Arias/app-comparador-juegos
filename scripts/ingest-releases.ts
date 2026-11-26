/**
 * Ingesta de novedades: lee las listas de nuevos lanzamientos y próximos de Steam y GOG (sin proxy: en Node
 * no hay CORS) y hace upsert en `releases` (PostgREST con la service_role key).
 *
 * Uso (desde la raíz del repo):  npm run ingest:releases -- [--dry-run]
 * Env:  SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY (no necesarias con --dry-run). La clave nunca se imprime.
 * Un fallo de red o de formato no borra nada y sale con código 1. Requiere la migración 0006.
 */
import { StoreError } from '../src/stores/errors';
import { GOG_RELEASES_URL, STEAM_FEATURED_URL, steamDetailsUrl, type ReleaseRow } from '../src/lib/releases';
import { runReleasesIngest } from '../src/lib/releasesIngest';

const dryRun = process.argv.includes('--dry-run');
const baseUrl = process.env.SUPABASE_URL?.replace(/\/+$/, '') ?? '';
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY ?? '';

async function getJson(url: string, store: 'steam' | 'gog' = 'steam'): Promise<unknown> {
  const res = await fetch(url, { signal: AbortSignal.timeout(20000), headers: { accept: 'application/json' } });
  if (!res.ok) throw new StoreError('http', store, `${store}: HTTP ${res.status}`);
  try {
    return await res.json();
  } catch {
    throw new StoreError('parse', store, `${store}: la respuesta no es JSON`);
  }
}

/** Upsert por (store_id, store_game_id, kind). En errores solo se muestra estado y cuerpo, nunca las cabeceras. */
async function upsert(rows: ReleaseRow[]): Promise<void> {
  const res = await fetch(`${baseUrl}/rest/v1/releases?on_conflict=store_id,store_game_id,kind`, {
    method: 'POST',
    headers: {
      apikey: serviceKey,
      authorization: `Bearer ${serviceKey}`,
      'content-type': 'application/json',
      prefer: 'resolution=merge-duplicates,return=minimal',
    },
    body: JSON.stringify(rows),
  });
  if (!res.ok) throw new Error(`PostgREST POST releases -> HTTP ${res.status}: ${(await res.text()).slice(0, 300)}`);
}

async function main(): Promise<void> {
  if (!dryRun && (!baseUrl || !serviceKey)) {
    console.error('Faltan SUPABASE_URL y/o SUPABASE_SERVICE_ROLE_KEY (o usa --dry-run).');
    process.exit(1);
  }
  try {
    const n = await runReleasesIngest({
      fetchFeatured: () => getJson(STEAM_FEATURED_URL),
      fetchDetails: (id) => getJson(steamDetailsUrl(id)),
      fetchGog: () => getJson(GOG_RELEASES_URL, 'gog'),
      upsert,
      dryRun,
      now: new Date(),
      delayMs: 600,
      log: console.log,
    });
    console.log(`\nResumen: ${n} lanzamientos${dryRun ? ' (dry-run, nada escrito)' : ' guardados'}`);
  } catch (e) {
    console.error(`ERROR: ${e instanceof Error ? e.message : String(e)}`);
    process.exit(1);
  }
}

void main();
