import { adapters } from '../stores';
import { StoreError, STORE_ERROR_MESSAGES } from '../stores/errors';
import type { Offer, StoreId } from '../stores/types';
import { groupOffers, type GameResult } from './grouping';

export { normalizeTitle, type GameResult } from './grouping';

const STORE_TIMEOUT_MS = 8000;

export interface StoreFailure {
  store: StoreId;
  name: string;
  reason: string;
}

export interface CompareResult {
  games: GameResult[];
  failed: StoreFailure[];
}

function withTimeout<T>(p: Promise<T>, ms: number, store: StoreId): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const t = setTimeout(() => reject(new StoreError('timeout', store)), ms);
    p.then(
      (v) => { clearTimeout(t); resolve(v); },
      (e) => { clearTimeout(t); reject(e); },
    );
  });
}

function reasonOf(e: unknown): string {
  if (e instanceof StoreError) return STORE_ERROR_MESSAGES[e.kind];
  return e instanceof Error ? e.message : String(e);
}

/** Consulta todas las tiendas en paralelo; una tienda caída no rompe el resto. */
export async function compareGame(query: string, country = 'ES'): Promise<CompareResult> {
  const settled = await Promise.allSettled(
    adapters.map((a) => withTimeout(a.search(query, country), STORE_TIMEOUT_MS, a.id)),
  );

  const failed: StoreFailure[] = [];
  const all: Offer[] = [];
  settled.forEach((r, i) => {
    if (r.status === 'rejected') {
      failed.push({ store: adapters[i].id, name: adapters[i].name, reason: reasonOf(r.reason) });
      return;
    }
    all.push(...r.value);
  });

  return { games: groupOffers(all, query), failed };
}
