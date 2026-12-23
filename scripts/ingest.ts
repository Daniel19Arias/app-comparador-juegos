/**
 * Ingesta de precios: consulta las tiendas para cada título de data/tracked-games.json y
 * escribe en Supabase (PostgREST con la service_role key) juegos, ofertas y price_points.
 *
 * Uso (desde la raíz del repo):  npm run ingest -- --dry-run [--limit=5]
 * Opciones de ahorro de minutos: --shard=i/n (solo el tramo i de n de la lista), --top=N (solo los N más pedidos),
 *       INGEST_CONCURRENCY (títulos a la vez, 4 por defecto; cada tienda sigue con pausa entre peticiones).
 * Env:  SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY (no necesarias con --dry-run),
 *       INGEST_DELAY_MS (pausa entre peticiones, 800 por defecto).
 * La clave nunca se imprime. Requiere aplicar antes la migración 0002.
 */
import { readFileSync } from 'node:fs';
import { adapters } from '../src/stores';
import { StoreError } from '../src/stores/errors';
import type { Offer } from '../src/stores/types';
import { groupOffers, isExtra, relevance, normalizeTitle } from '../src/services/grouping';
import {
  buildGameRow, buildOfferRow, mergeTracked, offerKey, parseShard, parseSteamKind, parseTrackedGames, steamAppId, runPool, selectShard, shouldInsertPricePoint, topTitles, withRetry,
  type GameKind, type OfferRow, type PriceSnapshot,
} from '../src/lib/ingest';

const COUNTRIES = ['ES']; // luego US, GB, MX
const SEARCH_TIMEOUT_MS = 20000;
const MAX_REQUESTED_TITLES = 30; // títulos pedidos por usuarios que se suman a la lista fija
const MAX_KIND_CHECKS = 120; // títulos sin tipo que se preguntan a Steam por ejecución (corta a ~200 peticiones cada 5 min)
const MAX_GAMES_PER_QUERY = 3; // "elden ring" puede traer también "elden ring nightreign"

const args = process.argv.slice(2);
const dryRun = args.includes('--dry-run');
const limitArg = args.find((a) => a.startsWith('--limit='));
const limit = limitArg ? Number(limitArg.split('=')[1]) : Infinity;
const shard = parseShard(args.find((a) => a.startsWith('--shard='))?.split('=')[1]);
const topArg = args.find((a) => a.startsWith('--top='));
const top = topArg ? Number(topArg.split('=')[1]) : 0;
const concurrency = Math.max(1, Number(process.env.INGEST_CONCURRENCY ?? 4));
const delayMs = Number(process.env.INGEST_DELAY_MS ?? 800);

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

const baseUrl = process.env.SUPABASE_URL?.replace(/\/+$/, '') ?? '';
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY ?? '';
if (!dryRun && (!baseUrl || !serviceKey)) {
  console.error('Faltan SUPABASE_URL y/o SUPABASE_SERVICE_ROLE_KEY (o usa --dry-run).');
  process.exit(1);
}

/** Llamada a PostgREST. En errores solo se muestra estado y cuerpo, nunca las cabeceras. */
async function rest<T>(method: 'GET' | 'POST', path: string, body?: unknown, prefer?: string): Promise<T> {
  const res = await fetch(`${baseUrl}/rest/v1/${path}`, {
    method,
    headers: {
      apikey: serviceKey,
      authorization: `Bearer ${serviceKey}`,
      'content-type': 'application/json',
      ...(prefer ? { prefer } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`PostgREST ${method} ${path.split('?')[0]} -> HTTP ${res.status}: ${text.slice(0, 300)}`);
  return (text ? JSON.parse(text) : []) as T;
}

// Tiendas presentes en la tabla `stores` (null = no se comprobó: dry-run). Una tienda nueva cuya fila aún no
// existe (p. ej. Nintendo sin la migración 0011) se omite: su oferta violaría la clave foránea y haría fallar el título entero.
let knownStores: Set<string> | null = null;

/** Ofertas con precio de un juego en un país, una consulta por tienda (con pausa y reintentos). */
async function fetchOffers(query: string, country: string): Promise<Offer[]> {
  const all: Offer[] = [];
  for (const a of adapters.filter((s) => !knownStores || knownStores.has(s.id))) {
    try {
      const offers = await withRetry(() => a.search(query, country, AbortSignal.timeout(SEARCH_TIMEOUT_MS)), {
        // Un cambio de formato no se arregla reintentando.
        shouldRetry: (e) => !(e instanceof StoreError && e.kind === 'parse'),
      });
      all.push(...offers);
    } catch (e) {
      console.warn(`  [${a.id}] "${query}" ${country}: ${e instanceof Error ? e.message : String(e)} (se omite esta tienda)`);
    }
    await sleep(delayMs);
  }
  return all;
}

interface IdRow { id: string; slug: string; kind?: GameKind | null }
interface ExistingOffer extends PriceSnapshot { id: string; store_id: string; store_game_id: string; country: string }

const inList = (vals: string[]) => `in.(${vals.map((v) => `"${v.replace(/"/g, '')}"`).join(',')})`;

const stats = { games: 0, offers: 0, pricePoints: 0, kinds: 0, failedTitles: 0 };

let kindChecks = MAX_KIND_CHECKS;

/**
 * Juego o complemento, según Steam. Solo se pregunta una vez por título (lo ya sabido no se toca) y es un dato secundario: si Steam no
 * responde o falta la migración 0021 (`kind` no viene en la fila), se deja para otro día sin afectar a los precios.
 */
async function saveKind(saved: IdRow, title: string, offers: Offer[]): Promise<void> {
  const appId = offers.map(steamAppId).find((x) => x !== null);
  if (saved.kind !== null || !appId || kindChecks <= 0) return;
  kindChecks--;
  try {
    const res = await fetch(`https://store.steampowered.com/api/appdetails?appids=${appId}&filters=basic`, { signal: AbortSignal.timeout(SEARCH_TIMEOUT_MS) });
    if (!res.ok) {
      kindChecks = 0; // límite de Steam: no se insiste en esta ejecución
      console.warn(`  tipo de los títulos: Steam responde HTTP ${res.status}, se sigue otro día`);
      return;
    }
    const kind = parseSteamKind(await res.json(), appId);
    if (!kind) return;
    await rest('POST', 'games?on_conflict=slug', [{ ...buildGameRow(title), kind }], 'resolution=merge-duplicates,return=minimal');
    stats.kinds++;
  } catch (e) {
    console.warn(`  tipo de "${title}": ${e instanceof Error ? e.message : String(e)}`);
  }
}

async function ingestTitle(title: string, country: string): Promise<void> {
  const offers = await fetchOffers(title, country);
  const q = normalizeTitle(title);
  const groups = groupOffers(offers, title)
    .filter((g) => !isExtra(g.title) && relevance(g.key, q) <= 1)
    .slice(0, MAX_GAMES_PER_QUERY);
  if (groups.length === 0) {
    console.log(`  sin resultados relevantes para "${title}" (${country})`);
    return;
  }
  const now = new Date().toISOString();

  if (dryRun) {
    for (const g of groups) {
      const slug = buildGameRow(g.title).slug;
      for (const o of g.offers) {
        const row = buildOfferRow(o, '<game_id>', country, now);
        console.log(`  [dry-run] ${slug} | ${row.store_id} | ${row.price ?? '-'} ${row.currency} (antes ${row.regular_price ?? '-'}, -${row.discount_pct ?? '?'}%)`);
      }
    }
    return;
  }

  // 1) Juegos (merge por slug). Se piden los ids de vuelta.
  const gameRows = groups.map((g) => buildGameRow(g.title));
  const saved = await rest<IdRow[]>('POST', 'games?on_conflict=slug', gameRows, 'resolution=merge-duplicates,return=representation');
  const idBySlug = new Map(saved.map((r) => [r.slug, r.id]));
  stats.games += saved.length;

  const rows: OfferRow[] = [];
  groups.forEach((g, i) => {
    const gameId = idBySlug.get(gameRows[i].slug);
    if (!gameId) return;
    for (const o of g.offers) rows.push(buildOfferRow(o, gameId, country, now));
  });
  if (rows.length === 0) return;

  // 2) Último valor guardado de esas ofertas (antes del upsert, que lo sobrescribe).
  const existing = await rest<ExistingOffer[]>(
    'GET',
    `offers?select=id,store_id,store_game_id,country,price,regular_price&country=eq.${country}` +
      `&store_id=${inList([...new Set(rows.map((r) => r.store_id))])}&store_game_id=${inList(rows.map((r) => r.store_game_id))}`,
  );
  const lastByKey = new Map(existing.map((e) => [offerKey(e), e]));

  // 3) Upsert de ofertas.
  const upserted = await rest<(ExistingOffer)[]>(
    'POST',
    'offers?on_conflict=store_id,store_game_id,country',
    rows,
    'resolution=merge-duplicates,return=representation',
  );
  stats.offers += upserted.length;

  // 4) price_points solo si el precio o el precio original cambió (o la oferta es nueva).
  const points = upserted
    .filter((u) => {
      const row = rows.find((r) => offerKey(r) === offerKey(u));
      return row && shouldInsertPricePoint(lastByKey.get(offerKey(u)), row);
    })
    .map((u) => {
      const row = rows.find((r) => offerKey(r) === offerKey(u))!;
      return { offer_id: u.id, price: row.price, regular_price: row.regular_price };
    });
  if (points.length > 0) {
    await rest('POST', 'price_points', points, 'return=minimal');
    stats.pricePoints += points.length;
  }
  // 5) Juego o DLC, solo de los títulos que aún no lo tienen.
  for (const [i, g] of groups.entries()) {
    const row = saved.find((r) => r.slug === gameRows[i].slug);
    if (row) await saveKind(row, g.title, g.offers);
  }
  console.log(`  ${groups.map((g) => g.title).join(' / ')}: ${upserted.length} ofertas, ${points.length} cambios de precio`);
}

async function main(): Promise<void> {
  const fixed = parseTrackedGames(JSON.parse(readFileSync('data/tracked-games.json', 'utf8')));
  let requested: string[] = [];
  if (!dryRun) {
    try {
      const rows = await rest<{ title: unknown }[]>('GET', `tracking_requests?select=title&order=requests.desc,last_requested_at.desc&limit=${MAX_REQUESTED_TITLES * 2}`);
      requested = rows.map((r) => r.title).filter((t): t is string => typeof t === 'string');
    } catch (e) {
      // Sin la migración 0005 (o con un fallo puntual) se sigue solo con la lista fija.
      console.warn(`  no se pudieron leer las peticiones de seguimiento: ${e instanceof Error ? e.message : String(e)}`);
    }
    try {
      knownStores = new Set((await rest<{ id: unknown }[]>('GET', 'stores?select=id')).map((r) => String(r.id)));
      const missing = adapters.filter((a) => !knownStores?.has(a.id)).map((a) => a.id);
      if (missing.length) console.warn(`  tiendas sin fila en «stores» (falta su migración), se omiten: ${missing.join(', ')}`);
    } catch (e) {
      console.warn(`  no se pudo leer la tabla stores (se consultan todas): ${e instanceof Error ? e.message : String(e)}`);
    }
  }
  const base = top > 0 ? topTitles(fixed, requested, top) : mergeTracked(fixed, requested, MAX_REQUESTED_TITLES);
  const titles = selectShard(base, shard).slice(0, limit);
  console.log(`Ingesta${dryRun ? ' (dry-run)' : ''}: ${titles.length} títulos (base ${base.length}${shard ? `, tramo ${shard.index}/${shard.total}` : ''}${top ? `, top ${top}` : ''}, concurrencia ${concurrency}) x ${COUNTRIES.join(',')}`);
  await runPool(titles, concurrency, async (title) => {
    for (const country of COUNTRIES) {
      console.log(`- ${title} (${country})`);
      try {
        await ingestTitle(title, country);
      } catch (e) {
        // Un título que falla no aborta el resto.
        stats.failedTitles++;
        console.error(`  ERROR: ${title}: ${e instanceof Error ? e.message : String(e)}`);
      }
    }
  });
  console.log(`\nResumen: ${stats.games} juegos, ${stats.offers} ofertas, ${stats.pricePoints} price_points, ${stats.kinds} tipos, ${stats.failedTitles} títulos con error`);
  // Si TODO falló (p. ej. migración no aplicada o clave inválida) se marca el job como fallido.
  if (!dryRun && stats.failedTitles === titles.length * COUNTRIES.length && titles.length > 0) process.exit(1);
}

void main();
