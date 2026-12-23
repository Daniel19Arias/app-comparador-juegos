/**
 * Regenera data/share-covers.json: el número de Steam de cada juego seguido, para que al compartir su ficha (WhatsApp, Telegram,
 * Instagram…) salga su portada y no la imagen general de Gangazo. Solo lectura: lee las ofertas públicas y comprueba que cada
 * portada existe. Uso: set -a; . ./.env.production; set +a; npx tsx --tsconfig scripts/tsconfig.json scripts/share-covers.ts
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { aliasFor } from '../src/features/aliases';
import { shareCoverUrl } from '../src/features/shareCover';
import { runPool } from '../src/lib/ingest';
import { isGreyCover } from '../src/lib/imageSize';
import { normalizeTitle } from '../src/services/grouping';

const base = process.env.EXPO_PUBLIC_SUPABASE_URL?.replace(/\/+$/, '');
const key = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
if (!base || !key) throw new Error('Faltan EXPO_PUBLIC_SUPABASE_URL y EXPO_PUBLIC_SUPABASE_ANON_KEY');

interface Row { store_game_id: string; games: { slug: string; kind: string | null } | null }

async function main(): Promise<void> {
  const rows: Row[] = [];
  for (let from = 0; ; from += 1000) {
    const res = await fetch(`${base}/rest/v1/offers?select=store_game_id,games(slug,kind)&store_id=eq.steam&country=eq.ES&order=id&offset=${from}&limit=1000`, { headers: { apikey: key as string } });
    if (!res.ok) throw new Error(`Supabase: HTTP ${res.status}`);
    const page = (await res.json()) as Row[];
    rows.push(...page);
    if (page.length < 1000) break;
  }
  const ids = new Map<string, number>();
  for (const r of rows) {
    if (!r.games || r.games.kind === 'extra' || !/^\d+$/.test(r.store_game_id)) continue;
    const k = r.games.slug.replace(/-/g, ' ');
    const id = Number(r.store_game_id);
    ids.set(k, Math.min(ids.get(k) ?? Infinity, id));
  }
  const games: string[] = JSON.parse(readFileSync('data/tracked-games.json', 'utf8')).games;
  const keys = [...new Set(games.map(normalizeTitle).filter(Boolean))].sort();
  const found: Record<string, number> = {};
  const idFor = (k: string) => ids.get(k) ?? ids.get(aliasFor(k) ?? '');
  await runPool(keys.filter((k) => idFor(k)), 8, async (k) => {
    const id = idFor(k) as number;
    const url = shareCoverUrl(id);
    if (isGreyCover(url)) return;
    const res = await fetch(url, { method: 'HEAD' }).catch(() => null);
    if (res?.ok && res.headers.get('content-type')?.startsWith('image/')) found[k] = id;
  });
  const sorted = Object.fromEntries(keys.filter((k) => k in found).map((k) => [k, found[k]]));
  writeFileSync('data/share-covers.json', `${JSON.stringify(sorted, null, 0).replace(/,/g, ',\n')}\n`);
  console.log(`${Object.keys(sorted).length} portadas de ${keys.length} juegos (${keys.filter((k) => !idFor(k)).length} sin oferta de Steam con ese nombre)`);
}

void main();
