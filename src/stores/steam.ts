import { storeFetchJson } from '../lib/http';
import { StoreError } from './errors';
import { MATCH_ALL, matchRank, normalizeTitle, splitEdition } from '../services/grouping';
import type { StoreAdapter, Offer } from './types';

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null;

/** Convierte la respuesta de storesearch en ofertas. Lanza StoreError('parse') si la forma es inválida. */
export function parseSteam(json: unknown, now = new Date().toISOString()): Offer[] {
  if (!isObj(json) || !Array.isArray(json.items)) throw new StoreError('parse', 'steam');
  return json.items.map((i: unknown): Offer => {
    if (!isObj(i) || typeof i.name !== 'string' || !i.name.trim() || (typeof i.id !== 'number' && typeof i.id !== 'string')) {
      throw new StoreError('parse', 'steam');
    }
    const p = isObj(i.price) ? i.price : null;
    if (p && (typeof p.final !== 'number' || typeof p.currency !== 'string')) throw new StoreError('parse', 'steam');
    return {
      store: 'steam',
      gameTitle: i.name,
      storeGameId: String(i.id),
      price: p ? (p.final as number) / 100 : null,
      regularPrice: p && typeof p.initial === 'number' ? p.initial / 100 : null,
      currency: p ? (p.currency as string) : 'EUR',
      url: `https://store.steampowered.com/app/${i.id}`,
      imageUrl: `https://cdn.cloudflare.steamstatic.com/steam/apps/${i.id}/header.jpg`,
      fetchedAt: now,
    };
  });
}

/** «79,99€», «10,--€», «$1,299.00» → número. El último separador con dos cifras (o «--») detrás es el de los decimales. */
function parseSteamAmount(text: string): number | null {
  const m = /\d[\d.,\s]*(?:--)?/.exec(text.replace(/&nbsp;/g, ' '));
  if (!m) return null;
  const raw = m[0].replace(/--$/, '00').replace(/\s/g, '');
  const dec = /[.,](\d{2})$/.exec(raw);
  const whole = (dec ? raw.slice(0, -3) : raw).replace(/\D/g, '');
  const n = Number(whole) + (dec ? Number(dec[1]) / 100 : 0);
  return n > 0 ? n : null;
}

/**
 * Las ediciones de Steam (Deluxe, Ultimate…) no son productos aparte: son opciones de compra de la misma ficha.
 * `appdetails?filters=packages,package_groups` las lista con su precio; aquí se convierten en ofertas propias
 * (solo las que son una edición reconocible, no demos ni lotes cualquiera).
 */
export function parseSteamEditions(json: unknown, appId: string, base: Offer, now = new Date().toISOString()): Offer[] {
  const entry = isObj(json) ? json[appId] : undefined;
  const data = isObj(entry) && isObj(entry.data) ? entry.data : null;
  if (!data || !Array.isArray(data.package_groups)) return [];
  const baseNorm = normalizeTitle(base.gameTitle);
  const out: Offer[] = [];
  for (const g of data.package_groups) {
    if (!isObj(g) || !Array.isArray(g.subs)) continue;
    for (const s of g.subs) {
      if (!isObj(s) || typeof s.option_text !== 'string' || typeof s.packageid !== 'number') continue;
      // «Edición - 99,99€», «Edición - 10,--€» o, rebajada, «Edición - <span class="discount_original_price">79,99€</span> 53,59€».
      const name = s.option_text.replace(/\s+-\s+<.*$/s, '').replace(/,--/g, ',00').replace(/\s+-\s+[^-]*\d[^-]*$/, '').trim();
      const norm = normalizeTitle(name);
      if (!norm || norm === baseNorm || splitEdition(norm).edition === 'standard') continue;
      const cents = typeof s.price_in_cents_with_discount === 'number' ? s.price_in_cents_with_discount : null;
      if (cents === null || cents <= 0) continue;
      const pct = typeof s.percent_savings === 'number' ? s.percent_savings : 0;
      const price = cents / 100;
      // Steam manda `percent_savings: 0` aunque esté rebajada: el precio normal solo viene tachado dentro del texto.
      const struck = parseSteamAmount(/discount_original_price[^>]*>([^<]*)</.exec(s.option_text)?.[1] ?? '');
      out.push({
        store: 'steam',
        gameTitle: name,
        storeGameId: `sub:${s.packageid}`,
        price,
        regularPrice: struck != null && struck > price ? struck : pct > 0 && pct < 100 ? Math.round((price / (1 - pct / 100)) * 100) / 100 : null,
        currency: base.currency,
        url: `https://store.steampowered.com/sub/${s.packageid}`,
        imageUrl: base.imageUrl,
        fetchedAt: now,
      });
    }
  }
  return out;
}

const EDITION_LOOKUPS = 3; // cuántos de los primeros resultados se miran (appdetails va de uno en uno)

export const steam: StoreAdapter = {
  id: 'steam',
  name: 'Steam',
  async search(query, country = 'ES', signal) {
    const url = `https://store.steampowered.com/api/storesearch/?term=${encodeURIComponent(query)}&cc=${country}&l=spanish`;
    const offers = parseSteam(await storeFetchJson('steam', url, { signal }));
    // Ediciones: un fallo aquí (límite de Steam, red) no debe estropear la búsqueda principal.
    const extra = await Promise.all(
      // Solo de los que encajan con lo buscado: Steam limita las peticiones y las de juegos sin relación no sirven.
      offers.filter((o) => matchRank(o.gameTitle, query) <= MATCH_ALL).slice(0, EDITION_LOOKUPS).map(async (o) => {
        try {
          const json = await storeFetchJson('steam', `https://store.steampowered.com/api/appdetails?appids=${o.storeGameId}&cc=${country}&l=spanish&filters=packages,package_groups`, { signal });
          return parseSteamEditions(json, o.storeGameId, o);
        } catch {
          if (signal?.aborted) throw new DOMException('Aborted', 'AbortError');
          return [];
        }
      }),
    );
    return [...offers, ...extra.flat()];
  },
};
