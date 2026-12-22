import { useEffect, useRef, useState } from 'react';
import { compareGame } from '../services/compare';
import { findGameForKey } from '../services/grouping';
import type { StoreId } from '../stores/types';
import type { Favorite } from './favorites';
import { discountPercent } from './filters';
import { loadLastPrices, saveLastPrices, withLastPrice, type LastPrices } from './lastPrices';
import { getAppStorage } from './storage';

/** Mejor precio de un favorito consultado ahora. */
export interface LivePrice { price: number; currency: string; store: StoreId; saving: number | null }

/** Mejor precio actual de los primeros favoritos (de uno en uno, con la caché de `compareGame`). Los fallos se ignoran. */
export function useLivePrices(items: Favorite[], country: string, isOwned: (k: string) => boolean): { live: Record<string, LivePrice>; saved: LastPrices } {
  const [live, setLive] = useState<Record<string, LivePrice>>({});
  const [saved, setSaved] = useState<LastPrices>({});
  const savedRef = useRef<LastPrices>({});
  useEffect(() => {
    void loadLastPrices(getAppStorage()).then((s) => { savedRef.current = { ...s, ...savedRef.current }; setSaved(savedRef.current); });
  }, []);
  const sig = items.slice(0, 8).map((f) => f.key).join('|') + country;
  useEffect(() => {
    const ctrl = new AbortController();
    (async () => {
      for (const f of items.slice(0, 8)) {
        if (ctrl.signal.aborted) return;
        if (isOwned(f.key)) continue;
        try {
          const res = await compareGame(f.title, country, ctrl.signal);
          const g = findGameForKey(res.games, f.key);
          if (g?.best && g.best.price != null && !ctrl.signal.aborted) {
            const best = g.best;
            const saving = discountPercent(g);
            setLive((prev) => ({ ...prev, [f.key]: { price: best.price as number, currency: best.currency, store: best.store, saving } }));
            savedRef.current = withLastPrice(savedRef.current, f.key, { price: best.price as number, currency: best.currency, store: best.store, saving, at: Date.now() });
            void saveLastPrices(getAppStorage(), savedRef.current);
          }
        } catch { /* sin precio para este favorito */ }
      }
    })();
    return () => ctrl.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sig]);
  return { live, saved };
}
