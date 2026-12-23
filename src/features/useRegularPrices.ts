import { useEffect, useMemo, useState } from 'react';
import { fetchRegularPrice } from '../services/freePrice';
import { needsRegularPrice, type RegularPrice } from './freePrice';
import type { FreeGame } from './freeGames';

/** Los gratis, con su precio habitual en cuanto la tienda lo confirma. Mientras tanto (o si no lo da) salen sin él. */
export function useRegularPrices<T extends FreeGame[] | null>(games: T, country: string): T {
  const [prices, setPrices] = useState<Record<string, RegularPrice>>({});
  const missing = (games ?? []).filter(needsRegularPrice);
  const ids = missing.map((g) => `${g.key}|${g.endsAt}`).join('\n');
  useEffect(() => {
    let alive = true;
    setPrices({});
    for (const g of missing) {
      void fetchRegularPrice(g, country).then((p) => { if (alive && p) setPrices((old) => ({ ...old, [g.key]: p })); });
    }
    return () => { alive = false; };
  }, [ids, country]); // eslint-disable-line react-hooks/exhaustive-deps
  return useMemo(() => (games?.map((g) => (needsRegularPrice(g) && prices[g.key] ? { ...g, ...prices[g.key] } : g)) ?? games) as T, [games, prices]);
}
