/**
 * Genera el pack diario de ideas de vídeo con datos REALES (ofertas y juegos gratis de Supabase, clave pública).
 * Uso: npm run marketing:pack  →  marketing/out/AAAA-MM-DD/pack.json y pack.md
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { parseDeals, type Deal } from '../../src/features/deals';
import { parseFreeGames } from '../../src/features/freeGames';
import { buildPack, knownMatcher, looksLikeDlc, packToMarkdown } from '../../src/features/marketing';
import { historicLowKeys, parseHistory } from '../../src/features/priceHistory';
import { normalizeTitle } from '../../src/services/grouping';

function env(name: string): string {
  const fromProc = process.env[name];
  if (fromProc) return fromProc;
  const m = readFileSync('.env.production', 'utf8').match(new RegExp(`^${name}=(.*)$`, 'm'));
  if (!m) throw new Error(`Falta ${name}`);
  return m[1].trim();
}

async function get(path: string): Promise<unknown> {
  const base = env('EXPO_PUBLIC_SUPABASE_URL').replace(/\/+$/, '');
  const key = env('EXPO_PUBLIC_SUPABASE_ANON_KEY');
  const res = await fetch(`${base}/rest/v1/${path}`, { headers: { apikey: key, Authorization: `Bearer ${key}` } });
  if (!res.ok) throw new Error(`${path}: HTTP ${res.status}`);
  return res.json();
}

/** Mínimos del historial SIN contar Nintendo (su feed no es fiable) y sin marcar ofertas de Nintendo. Nunca lanza. */
async function historicLows(candidates: Deal[]): Promise<Set<string>> {
  const list = candidates.filter((d) => d.store !== 'nintendo' && normalizeTitle(d.title)).slice(0, 24);
  if (list.length === 0) return new Set();
  try {
    const filters = list.map((d) => `game_title.ilike.*${normalizeTitle(d.title).split(' ').join('*')}*`).join(',');
    const rows = await get(`price_history?select=game_title,store,currency,price,valid_from&country=eq.ES&or=(${encodeURIComponent(filters)})&order=valid_from.asc&limit=1000`);
    const points = parseHistory(rows).filter((p) => p.store !== 'nintendo');
    return historicLowKeys(list.map((d) => ({ key: normalizeTitle(d.title), price: d.price, currency: d.currency })), points, normalizeTitle);
  } catch {
    return new Set();
  }
}

async function main() {
  const now = Date.now();
  const [dealsRaw, freeRaw] = await Promise.all([
    get('featured_deals?select=*&country=eq.ES&order=discount_pct.desc&limit=24'),
    get('current_free_games?select=*&order=ends_at.asc.nullslast&limit=8'),
  ]);
  const deals = parseDeals(dealsRaw, 24);
  const tracked = (JSON.parse(readFileSync('data/tracked-games.json', 'utf8')) as { games: string[] }).games;
  const isKnown = knownMatcher(tracked);
  // Mínimo del historial: solo para candidatos que ya pasan el filtro (una petición a `price_history`).
  const exclude = existsSync('marketing/exclude.json') ? (JSON.parse(readFileSync('marketing/exclude.json', 'utf8')) as { titles: string[] }).titles : [];
  const held = knownMatcher(exclude);
  const candidates = deals.filter((d) => !looksLikeDlc(d.title) && !held(d.title) && isKnown(d.title));
  const lows = await historicLows(candidates);
  console.log(`${deals.length} ofertas → ${candidates.length} de títulos conocidos sin DLC → ${lows.size} en mínimo del historial`);
  const ideas = buildPack(deals, parseFreeGames(freeRaw, now), now, { isKnown, lows, exclude });
  const day = new Date(now).toISOString().slice(0, 10);
  const dir = `marketing/out/${day}`;
  mkdirSync(dir, { recursive: true });
  writeFileSync(`${dir}/pack.json`, JSON.stringify(ideas, null, 2));
  writeFileSync(`${dir}/pack.md`, packToMarkdown(ideas, day));
  console.log(`${ideas.length} ideas → ${dir}/pack.md`);
}

main().catch((e) => {
  console.error(String(e));
  process.exit(1);
});
