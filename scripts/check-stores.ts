/**
 * Monitor de formatos: lanza consultas conocidas contra cada adaptador activo (sin proxy;
 * en Node no hay CORS) y sale con código 1 si alguna tienda cambió de formato.
 * Uso: npm run check:stores
 * 'react-native' se resuelve al stub con scripts/tsconfig.json (ver el script npm).
 */
import { adapters } from '../src/stores';
import { evaluateStore, formatReport, type QueryOutcome } from '../src/lib/storeHealth';

const QUERIES = ['the witcher 3', 'hades', 'elden ring'];
const PAUSE_MS = 500;
const TIMEOUT_MS = 20000;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function main(): Promise<void> {
  // Tiendas en paralelo; las consultas de cada tienda, en serie y con pausa para no abusar.
  const results = await Promise.all(
    adapters.map(async (a) => {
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
  if (results.some((r) => !r.ok)) {
    console.error('\nAlguna tienda falla: revisar su adaptador (o comprobar que no bloquea las IP del runner).');
    process.exit(1);
  }
}

void main();
