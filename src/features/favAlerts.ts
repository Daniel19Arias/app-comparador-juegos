import { isOwnedIn } from './owned';
import type { Favorite } from './favorites';
import type { Release } from './releases';
import { normalizeTitle } from '../services/grouping';
import type { GameResult } from '../services/grouping';

/** «Avisar de todos mis favoritos» (Ajustes, iPhone): '1' = activo. Solo en este dispositivo. */
export const FAV_ALERTS_KEY = 'favalerts.v1';
/** Descuento mínimo (sobre el precio normal) para avisar de un favorito. */
export const FAV_DISCOUNT_PCT = 30;
/** Favoritos que se consultan por pasada (cada uno son varias peticiones). */
export const MAX_FAVS_PER_RUN = 8;
/** Un lanzamiento solo se avisa si es de los últimos días (al activarlo no se avisa de lo antiguo). */
export const LAUNCH_RECENT_DAYS = 14;

export interface FavHit {
  id: string;
  key: string;
  title: string;
  kind: 'low' | 'sale';
  price: number;
  currency: string;
  store: string;
  url: string;
  discountPct: number | null;
}

export interface Launch {
  id: string;
  title: string;
  url: string;
}

/** Favoritos a consultar: sin los que ya tienes, como mucho `max`. */
export const pickFavorites = (favs: Favorite[], owned: string[], max = MAX_FAVS_PER_RUN): Favorite[] =>
  favs.filter((f) => !isOwnedIn(owned, f.key)).slice(0, max);

/** Descuento entero sobre el precio normal; null si no hay precio normal mayor que el actual. */
export function discountOf(price: number, regular: number | null | undefined): number | null {
  if (regular == null || !(regular > price) || !(price >= 0)) return null;
  return Math.round((1 - price / regular) * 100);
}

/**
 * Favoritos que merecen aviso: mínimo histórico (`lows`, claves de juego) o descuento >= `FAV_DISCOUNT_PCT`.
 * Si se dan los dos, avisa solo del mínimo. El id incluye tipo y precio: un precio nuevo vuelve a avisar.
 */
export function favoriteHits(favs: Favorite[], games: Map<string, GameResult>, lows: Set<string>): FavHit[] {
  const out: FavHit[] = [];
  for (const f of favs) {
    const g = games.get(f.key);
    const best = g?.best;
    if (!g || !best || best.price == null) continue;
    const discountPct = discountOf(best.price, best.regularPrice);
    const kind = lows.has(g.key) ? 'low' : discountPct != null && discountPct >= FAV_DISCOUNT_PCT ? 'sale' : null;
    if (!kind) continue;
    out.push({ id: `v|${f.key}|${kind}|${best.price}`, key: f.key, title: f.title, kind, price: best.price, currency: best.currency, store: best.store, url: best.url, discountPct });
  }
  return out;
}

const dayDiff = (a: string, b: string) => (Date.parse(`${a}T00:00:00Z`) - Date.parse(`${b}T00:00:00Z`)) / 86_400_000;

/**
 * Favoritos (no marcados «Ya lo tengo») cuyo juego ya está a la venta según tiendas o lista manual:
 * lanzamiento (`kind: 'new'`, o próximo con fecha confirmada ya pasada) de los últimos `LAUNCH_RECENT_DAYS` días.
 * Una sola vez por juego: el id no lleva precio ni tienda.
 */
export function launchedFavorites(
  favs: Favorite[], owned: string[], releases: Release[], today: string = new Date().toISOString().slice(0, 10),
): Launch[] {
  const out: Launch[] = [];
  const done = new Set<string>();
  for (const f of favs) {
    if (isOwnedIn(owned, f.key)) continue;
    const nk = normalizeTitle(f.title);
    const id = `r|${nk}`;
    if (done.has(id)) continue;
    const r = releases.find((x) => {
      if (!x.releaseDate || normalizeTitle(x.title) !== nk) return false;
      const age = dayDiff(today, x.releaseDate);
      return age >= 0 && age <= LAUNCH_RECENT_DAYS && (x.kind === 'new' || x.confirmed);
    });
    if (!r) continue;
    done.add(id);
    out.push({ id, title: f.title, url: r.url ?? r.links?.[0]?.url ?? '' });
  }
  return out;
}
