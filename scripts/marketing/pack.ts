/**
 * Genera el pack diario de ideas de vídeo con datos REALES (ofertas y juegos gratis de Supabase, clave pública).
 * Uso: npm run marketing:pack  →  marketing/out/AAAA-MM-DD/pack.json y pack.md
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { parseDeals } from '../../src/features/deals';
import { parseFreeGames } from '../../src/features/freeGames';
import { buildPack, knownMatcher, looksLikeDlc, packToMarkdown } from '../../src/features/marketing';
import { fetchHistoricLows } from '../../src/services/priceHistory';
import { normalizeTitle, type GameResult } from '../../src/services/grouping';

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
  process.env.EXPO_PUBLIC_SUPABASE_URL = env('EXPO_PUBLIC_SUPABASE_URL');
  process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY = env('EXPO_PUBLIC_SUPABASE_ANON_KEY');
  const exclude = existsSync('marketing/exclude.json') ? (JSON.parse(readFileSync('marketing/exclude.json', 'utf8')) as { titles: string[] }).titles : [];
  const held = knownMatcher(exclude);
  const candidates = deals.filter((d) => !looksLikeDlc(d.title) && !held(d.title) && isKnown(d.title));
  const lows = await fetchHistoricLows(
    candidates.map((d) => ({ key: normalizeTitle(d.title), title: d.title, best: { price: d.price, currency: d.currency } }) as unknown as GameResult),
    'ES',
  );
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
