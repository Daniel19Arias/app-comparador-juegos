import { adapters } from '../stores';
import type { Offer } from '../stores/types';

/** Consulta todas las tiendas en paralelo; una tienda caída no rompe el resto. */
export async function compareGame(query: string): Promise<Offer[]> {
  const results = await Promise.allSettled(adapters.map((a) => a.search(query)));
  return results
    .flatMap((r) => (r.status === 'fulfilled' ? r.value : []))
    .sort((a, b) => (a.price ?? Infinity) - (b.price ?? Infinity));
}
