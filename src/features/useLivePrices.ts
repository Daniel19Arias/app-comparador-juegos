import { useEffect, useRef, useState } from 'react';
import { compareGame } from '../services/compare';
import { aliasFor } from './aliases';
import { findGameForKey } from '../services/grouping';
import type { StoreId } from '../stores/types';
import type { Favorite } from './favorites';
import { discountPercent } from './filters';
import { loadLastPrices, saveLastPrices, withLastPrice, type LastPrices } from './lastPrices';
import { getAppStorage } from './storage';

/** Mejor precio de un favorito consultado ahora. */
export interface LivePrice { price: number; currency: string; store: StoreId; saving: number | null }

/** Cuántos favoritos se consultan sin pedirlo: cada uno pregunta a todas las tiendas. */
export const AUTO_PRICES = 8;

/** Mejor precio actual de los primeros `limit` favoritos (de dos en dos, con la caché de `compareGame`). Los fallos se ignoran. */
export function useLivePrices(items: Favorite[], country: string, isOwned: (k: string) => boolean, limit = AUTO_PRICES): { live: Record<string, LivePrice>; saved: LastPrices } {
  const [live, setLive] = useState<Record<string, LivePrice>>({});
  const [saved, setSaved] = useState<LastPrices>({});
  const savedRef = useRef<LastPrices>({});
  useEffect(() => {
    void loadLastPrices(getAppStorage()).then((s) => { savedRef.current = { ...s, ...savedRef.current }; setSaved(savedRef.current); });
  }, []);
  const sig = items.slice(0, limit).map((f) => f.key).join('|') + country;
  useEffect(() => {
    const ctrl = new AbortController();
    const queue = items.slice(0, limit).filter((f) => !isOwned(f.key));
    const worker = async () => {
      for (let f = queue.shift(); f && !ctrl.signal.aborted; f = queue.shift()) {
        const key = f.key;
        try {
          const res = await compareGame(f.title, country, ctrl.signal);
          const alias = aliasFor(key);
          const g = findGameForKey(res.games, key) ?? (alias ? findGameForKey(res.games, alias) : null);
          if (g?.best && g.best.price != null && !ctrl.signal.aborted) {
            const best = g.best;
            const saving = discountPercent(g);
            setLive((prev) => ({ ...prev, [key]: { price: best.price as number, currency: best.currency, store: best.store, saving } }));
            savedRef.current = withLastPrice(savedRef.current, key, { price: best.price as number, currency: best.currency, store: best.store, saving, at: Date.now() });
            void saveLastPrices(getAppStorage(), savedRef.current);
          }
        } catch { /* sin precio para este favorito */ }
      }
    };
    void Promise.all([worker(), worker()]);
    return () => ctrl.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sig]);
  return { live, saved };
}
