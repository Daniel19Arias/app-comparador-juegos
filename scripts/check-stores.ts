/**
 * Monitor de formatos: lanza consultas conocidas contra cada adaptador activo (sin proxy;
 * en Node no hay CORS) y sale con código 1 si alguna tienda cambió de formato.
 * Uso: npm run check:stores
 * 'react-native' se resuelve al stub con scripts/tsconfig.json (ver el script npm).
 */
import { adapters } from '../src/stores';
import { StoreError } from '../src/stores/errors';
import { EPIC_FREE_URL, parseEpicFreeGames } from '../src/lib/freeGames';
import { evaluateStore, formatReport, type QueryOutcome } from '../src/lib/storeHealth';

// «hades» y «the witcher 3» también están en Nintendo eShop (Switch), así que cubren las 6 tiendas.
const QUERIES = ['the witcher 3', 'hades', 'elden ring'];
const PAUSE_MS = 500;
const TIMEOUT_MS = 20000;

// Tiendas que bloquean las IP del runner (p. ej. Epic con su desafío anti-bot): su fallo se informa pero no abre la incidencia.
const IGNORED = (process.env.CHECK_STORES_IGNORE ?? '').split(',').map((s) => s.trim()).filter(Boolean);
// Para probar solo algunas tiendas en local: CHECK_STORES_ONLY=nintendo npm run check:stores
const ONLY = (process.env.CHECK_STORES_ONLY ?? '').split(',').map((s) => s.trim()).filter(Boolean);

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function main(): Promise<void> {
  // Tiendas en paralelo; las consultas de cada tienda, en serie y con pausa para no abusar.
  const results = await Promise.all(
    adapters.filter((a) => !ONLY.length || ONLY.includes(a.id)).map(async (a) => {
      const outcomes: QueryOutcome[] = [];
      for (const query of QUERIES) {
        try {
          outcomes.push({ query, offers: await a.search(query, 'ES', AbortSignal.timeout(TIMEOUT_MS)) });
        } catch (error) {
          outcomes.push({ query, error });
        }
        await sleep(PAUSE_MS);
      }
      return evaluateStore(a.id, outcomes);
    }),
  );
  console.log('Ofertas con precio por consulta:\n');
  console.log(formatReport(results, QUERIES));
  // Juegos gratis (opcional): solo avisa si cambia la forma del JSON; 0 juegos gratis es normal.
  let freeBroken = false;
  try {
    const res = await fetch(EPIC_FREE_URL, { signal: AbortSignal.timeout(TIMEOUT_MS) });
    if (!res.ok) throw new StoreError('http', 'epic', `HTTP ${res.status}`);
    console.log(`\nJuegos gratis de Epic ahora: ${parseEpicFreeGames(await res.json()).length}`);
  } catch (error) {
    // Red/timeout aislados no cuentan; sí un cambio de formato (parse) o de endpoint (http).
    freeBroken = error instanceof StoreError && (error.kind === 'parse' || error.kind === 'http');
    console.error(`\nJuegos gratis de Epic: ${error instanceof Error ? error.message : String(error)}`);
  }
  const ignored = results.filter((r) => !r.ok && IGNORED.includes(r.store));
  if (ignored.length) console.log(`\nIgnoradas (bloquean las IP del runner): ${ignored.map((r) => r.store).join(', ')}`);
  if (results.some((r) => !r.ok && !IGNORED.includes(r.store)) || freeBroken) {
    console.error('\nAlguna tienda falla: revisar su adaptador (o comprobar que no bloquea las IP del runner).');
    process.exit(1);
  }
}

void main();
