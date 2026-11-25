/**
 * Ingesta de juegos gratis: descarga las promociones de Epic (sin proxy: en Node no hay CORS),
 * las parsea y hace upsert en free_games (PostgREST con la service_role key).
 *
 * Uso (desde la raíz del repo):  npm run ingest:free -- [--dry-run]
 * Env:  SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY (no necesarias con --dry-run). La clave nunca se imprime.
 * Un fallo de red o de formato no borra nada y sale con código 1. Requiere la migración 0003.
 */
import { StoreError } from '../src/stores/errors';
import { EPIC_FREE_URL, type FreeGameRow } from '../src/lib/freeGames';
import { runFreeIngest } from '../src/lib/freeGamesIngest';

const dryRun = process.argv.includes('--dry-run');
const baseUrl = process.env.SUPABASE_URL?.replace(/\/+$/, '') ?? '';
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY ?? '';

async function fetchEpicJson(): Promise<unknown> {
  const res = await fetch(EPIC_FREE_URL, { signal: AbortSignal.timeout(20000), headers: { accept: 'application/json' } });
  if (!res.ok) throw new StoreError('http', 'epic', `epic: HTTP ${res.status}`);
  try {
    return await res.json();
  } catch {
    throw new StoreError('parse', 'epic', 'epic: la respuesta no es JSON');
  }
}

/** Upsert por (store_id, store_game_id). En errores solo se muestra estado y cuerpo, nunca las cabeceras. */
async function upsert(rows: FreeGameRow[]): Promise<void> {
  const res = await fetch(`${baseUrl}/rest/v1/free_games?on_conflict=store_id,store_game_id`, {
    method: 'POST',
    headers: {
      apikey: serviceKey,
      authorization: `Bearer ${serviceKey}`,
      'content-type': 'application/json',
      prefer: 'resolution=merge-duplicates,return=minimal',
    },
    body: JSON.stringify(rows),
  });
  if (!res.ok) throw new Error(`PostgREST POST free_games -> HTTP ${res.status}: ${(await res.text()).slice(0, 300)}`);
}

async function main(): Promise<void> {
  if (!dryRun && (!baseUrl || !serviceKey)) {
    console.error('Faltan SUPABASE_URL y/o SUPABASE_SERVICE_ROLE_KEY (o usa --dry-run).');
    process.exit(1);
  }
  try {
    const n = await runFreeIngest({ fetchJson: fetchEpicJson, upsert, dryRun, now: new Date(), log: console.log });
    console.log(`\nResumen: ${n} juegos gratis${dryRun ? ' (dry-run, nada escrito)' : ' guardados'}`);
  } catch (e) {
    console.error(`ERROR: ${e instanceof Error ? e.message : String(e)}`);
    process.exit(1);
  }
}

void main();
