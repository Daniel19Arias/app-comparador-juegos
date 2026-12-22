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
import { runPush, type PendingGame, type PushSub } from '../src/lib/pushSend';
import * as webpushNs from 'web-push';

// web-push es CommonJS: según el cargador, la API cuelga de `default` o del propio módulo.
const webpush: typeof webpushNs = (webpushNs as unknown as { default?: typeof webpushNs }).default ?? webpushNs;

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
  const res = await post(rows);
  if (res.ok) return;
  const body = (await res.text()).slice(0, 300);
  // Migración 0020 sin aplicar: las columnas regular_price/currency no existen. Se guarda igual sin precio habitual
  // (la ingesta y los avisos push no deben romperse por esto).
  if (res.status === 400 && /regular_price|currency/.test(body)) {
    console.warn('AVISO: falta la migración 0020 (precio habitual); se guarda sin precio habitual.');
    const slim = rows.map(({ regular_price: _p, currency: _c, ...rest }) => rest);
    const retry = await post(slim as unknown as FreeGameRow[]);
    if (!retry.ok) throw new Error(`PostgREST POST free_games -> HTTP ${retry.status}: ${(await retry.text()).slice(0, 300)}`);
    return;
  }
  throw new Error(`PostgREST POST free_games -> HTTP ${res.status}: ${body}`);
}

function post(rows: FreeGameRow[]): Promise<Response> {
  return fetch(`${baseUrl}/rest/v1/free_games?on_conflict=store_id,store_game_id`, {
    method: 'POST',
    headers: {
      apikey: serviceKey,
      authorization: `Bearer ${serviceKey}`,
      'content-type': 'application/json',
      prefer: 'resolution=merge-duplicates,return=minimal',
    },
    body: JSON.stringify(rows),
  });
}

const rest = (path: string, init: RequestInit = {}) =>
  fetch(`${baseUrl}/rest/v1/${path}`, {
    ...init,
    signal: AbortSignal.timeout(20000),
    headers: { apikey: serviceKey, authorization: `Bearer ${serviceKey}`, 'content-type': 'application/json', ...(init.headers as Record<string, string> | undefined) },
  });

async function restJson<T>(path: string): Promise<T> {
  const res = await rest(path);
  if (!res.ok) throw new Error(`PostgREST GET ${path.split('?')[0]} -> HTTP ${res.status}: ${(await res.text()).slice(0, 200)}`);
  return (await res.json()) as T;
}

/** Par VAPID guardado en push_config; si no existe, se crea (la clave privada solo vive en la base). */
async function vapidKeys(): Promise<{ public_key: string; private_key: string }> {
  const rows = await restJson<{ public_key: string; private_key: string }[]>('push_config?select=public_key,private_key&id=eq.1');
  if (rows[0]) return rows[0];
  const k = webpush.generateVAPIDKeys();
  const row = { id: 1, public_key: k.publicKey, private_key: k.privateKey };
  const res = await rest('push_config?on_conflict=id', { method: 'POST', headers: { prefer: 'resolution=ignore-duplicates,return=minimal' }, body: JSON.stringify(row) });
  if (!res.ok) throw new Error(`PostgREST POST push_config -> HTTP ${res.status}`);
  return { public_key: k.publicKey, private_key: k.privateKey };
}

/** Avisa por push de los gratis nuevos. Cualquier fallo (p. ej. migración 0007 sin aplicar) se registra y no rompe la ingesta. */
async function pushNew(): Promise<void> {
  try {
    const keys = await vapidKeys();
    webpush.setVapidDetails('https://app-comparador-juegos.vercel.app', keys.public_key, keys.private_key);
    const nowIso = new Date().toISOString();
    const n = await runPush({
      fetchPending: () =>
        restJson<PendingGame[]>(
          `free_games?select=store_id,store_game_id,title,ends_at&notified_at=is.null&and=(or(starts_at.is.null,starts_at.lte.${nowIso}),or(ends_at.is.null,ends_at.gt.${nowIso}))`,
        ),
      fetchSubs: () => restJson<PushSub[]>('push_subscriptions?select=endpoint,p256dh,auth&limit=5000'),
      send: async (sub, payload) => {
        try {
          await webpush.sendNotification({ endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } }, payload, { TTL: 86400, timeout: 10_000 });
          return 'ok';
        } catch (e) {
          const code = (e as { statusCode?: number }).statusCode;
          return code === 404 || code === 410 ? 'gone' : 'error';
        }
      },
      deleteSub: async (endpoint) => { await rest(`push_subscriptions?endpoint=eq.${encodeURIComponent(endpoint)}`, { method: 'DELETE' }); },
      markNotified: async (games) => {
        const ids = games.map((g) => `"${g.store_game_id.replace(/"/g, '')}"`).join(',');
        const res = await rest(`free_games?store_game_id=in.(${ids})&notified_at=is.null`, { method: 'PATCH', headers: { prefer: 'return=minimal' }, body: JSON.stringify({ notified_at: nowIso }) });
        if (!res.ok) throw new Error(`PostgREST PATCH free_games -> HTTP ${res.status}`);
      },
      log: console.log,
    });
    console.log(`Push: ${n} notificaciones enviadas`);
  } catch (e) {
    console.warn(`AVISO push omitido: ${e instanceof Error ? e.message : String(e)}`);
  }
}

async function main(): Promise<void> {
  if (!dryRun && (!baseUrl || !serviceKey)) {
    console.error('Faltan SUPABASE_URL y/o SUPABASE_SERVICE_ROLE_KEY (o usa --dry-run).');
    process.exit(1);
  }
  try {
    const n = await runFreeIngest({ fetchJson: fetchEpicJson, upsert, dryRun, now: new Date(), log: console.log });
    console.log(`\nResumen: ${n} juegos gratis${dryRun ? ' (dry-run, nada escrito)' : ' guardados'}`);
    if (!dryRun) await pushNew();
  } catch (e) {
    console.error(`ERROR: ${e instanceof Error ? e.message : String(e)}`);
    process.exit(1);
  }
}

void main();
