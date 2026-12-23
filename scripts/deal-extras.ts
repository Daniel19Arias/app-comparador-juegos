/**
 * Regenera `data/deal-extras.json`: títulos que Steam clasifica como DLC, banda sonora, demo… (`appdetails`, campo `type`), para que los
 * listados de ofertas no los enseñen como juegos. Muchos no lo dicen en el nombre («Age of Empires IV: The Sultans Ascend»).
 *
 * Uso (desde la raíz):  set -a; . ./.env.production; set +a; npx tsx --tsconfig scripts/tsconfig.json scripts/deal-extras.ts
 * Solo LEE (tablas públicas con la clave publishable y la tienda de Steam, directa y despacio: Steam corta a ~200 peticiones cada 5 min).
 * Lo ya comprobado se conserva; un título sin respuesta no se añade.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import tracked from '../data/tracked-games.json';
import { dealGameKey } from '../src/features/dealVariants';
import { isAddOn, normalizeTitle } from '../src/services/grouping';

const FILE = 'data/deal-extras.json';
const PAUSE_MS = 1500;
const base = process.env.EXPO_PUBLIC_SUPABASE_URL ?? '';
const key = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '';
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

interface Row { url: string; games: { title: string } | null }

async function steamRows(): Promise<Row[]> {
  const out: Row[] = [];
  for (let offset = 0; ; offset += 1000) {
    const res = await fetch(`${base}/rest/v1/offers?select=url,games(title)&store_id=eq.steam&country=eq.ES&order=id&limit=1000&offset=${offset}`, { headers: { apikey: key } });
    if (!res.ok) throw new Error(`offers -> HTTP ${res.status}`);
    const page = (await res.json()) as Row[];
    out.push(...page);
    if (page.length < 1000) return out;
  }
}

/** Tipo de Steam («game», «dlc», «music»…); null si no responde o no lo dice. */
async function steamType(id: string): Promise<string | null> {
  for (let attempt = 0; attempt < 3; attempt++) {
    const res = await fetch(`https://store.steampowered.com/api/appdetails?appids=${id}&filters=basic`, { signal: AbortSignal.timeout(15_000) }).catch(() => null);
    if (res?.ok) {
      const body = (await res.json().catch(() => null)) as Record<string, { data?: { type?: string } }> | null;
      return body?.[id]?.data?.type ?? null;
    }
    await wait(60_000); // límite de Steam: se espera y se repite
  }
  return null;
}

async function main(): Promise<void> {
  const known = new Set((JSON.parse(readFileSync(FILE, 'utf8')) as { titles: string[] }).titles);
  const trackedKeys = new Set((tracked as { games: string[] }).games.map(dealGameKey));
  const pending = new Map<string, string>();
  for (const { url, games } of await steamRows()) {
    const id = url.match(/\/app\/(\d+)/)?.[1];
    const title = games?.title ?? '';
    const k = normalizeTitle(title);
    if (id && k && !known.has(k) && !isAddOn(title) && !trackedKeys.has(dealGameKey(title))) pending.set(k, id);
  }
  console.log(`${pending.size} títulos por comprobar`);
  let done = 0;
  for (const [k, id] of pending) {
    const type = await steamType(id);
    if (type && type !== 'game') known.add(k);
    if (++done % 50 === 0) console.log(`${done}/${pending.size} · ${known.size} complementos`);
    await wait(PAUSE_MS);
  }
  writeFileSync(FILE, `${JSON.stringify({ titles: [...known].sort() }, null, 1)}\n`);
  console.log(`Guardados ${known.size} complementos`);
}

void main();
