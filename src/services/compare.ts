import { adapters } from '../stores';
import type { Offer, StoreId } from '../stores/types';

const STORE_TIMEOUT_MS = 8000;

export interface GameResult {
  key: string; // título normalizado
  title: string;
  imageUrl?: string;
  offers: Offer[]; // ordenadas por precio ascendente (null al final)
  best: Offer | null; // oferta más barata con precio
}

export interface StoreFailure {
  store: StoreId;
  name: string;
  reason: string;
}

export interface CompareResult {
  games: GameResult[];
  failed: StoreFailure[];
}

export function normalizeTitle(title: string): string {
  return title
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[™®©]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

const byPrice = (a: Offer, b: Offer) => (a.price ?? Infinity) - (b.price ?? Infinity);

const EXTRA_RE =
  /\b(soundtrack|ost|artbook|art book|dlc|season pass|expansion pass|cosmetic|cosmetics|cosmeticos)\b/;

/** Heurística: banda sonora / DLC / complemento. */
const isExtra = (title: string): boolean => EXTRA_RE.test(normalizeTitle(title));

/** 0 = igual, 1 = empieza por la query, 2 = contiene como palabra, 3 = resto. */
function relevance(key: string, q: string): number {
  if (!q) return 3;
  if (key === q) return 0;
  if (key.startsWith(`${q} `)) return 1;
  if (` ${key} `.includes(` ${q} `)) return 2;
  return 3;
}

function withTimeout<T>(p: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const t = setTimeout(() => reject(new Error('Tiempo de espera agotado')), ms);
    p.then(
      (v) => { clearTimeout(t); resolve(v); },
      (e) => { clearTimeout(t); reject(e); },
    );
  });
}

/** Consulta todas las tiendas en paralelo; una tienda caída no rompe el resto. */
export async function compareGame(query: string): Promise<CompareResult> {
  const settled = await Promise.allSettled(
    adapters.map((a) => withTimeout(a.search(query), STORE_TIMEOUT_MS)),
  );

  const failed: StoreFailure[] = [];
  const groups = new Map<string, Offer[]>();

  settled.forEach((r, i) => {
    if (r.status === 'rejected') {
      const reason = r.reason instanceof Error ? r.reason.message : String(r.reason);
      failed.push({ store: adapters[i].id, name: adapters[i].name, reason });
      return;
    }
    for (const o of r.value) {
      const key = normalizeTitle(o.gameTitle);
      if (!key) continue;
      const list = groups.get(key);
      if (list) list.push(o);
      else groups.set(key, [o]);
    }
  });

  const games: GameResult[] = [...groups.entries()].map(([key, list]) => {
    // Una sola oferta por tienda (p. ej. Epic devuelve varias entradas con el mismo título):
    // se conserva la más barata con precio; ordenar primero deja esa oferta como la primera de su tienda.
    const seen = new Set<StoreId>();
    const offers = [...list].sort(byPrice).filter((o) => {
      if (seen.has(o.store)) return false;
      seen.add(o.store);
      return true;
    });
    return {
      key,
      title: offers[0].gameTitle,
      imageUrl: offers.find((o) => o.imageUrl)?.imageUrl,
      offers,
      best: offers.find((o) => o.price != null) ?? null,
    };
  });
  const q = normalizeTitle(query);
  games.sort((a, b) => {
    const ex = Number(isExtra(a.title)) - Number(isExtra(b.title));
    if (ex) return ex;
    const rel = relevance(a.key, q) - relevance(b.key, q);
    if (rel) return rel;
    const stores = new Set(b.offers.map((o) => o.store)).size - new Set(a.offers.map((o) => o.store)).size;
    if (stores) return stores;
    return (a.best?.price ?? Infinity) - (b.best?.price ?? Infinity);
  });

  return { games, failed };
}
