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
    const offers = [...list].sort(byPrice);
    return {
      key,
      title: offers[0].gameTitle,
      imageUrl: offers.find((o) => o.imageUrl)?.imageUrl,
      offers,
      best: offers.find((o) => o.price != null) ?? null,
    };
  });
  games.sort((a, b) => (a.best?.price ?? Infinity) - (b.best?.price ?? Infinity));

  return { games, failed };
}
