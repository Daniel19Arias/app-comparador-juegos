import { storeFetch } from '../lib/http';
import type { StoreAdapter, Offer } from './types';

// Endpoints públicos de Microsoft (sin clave). Dos pasos: autosuggest -> detalle con precio.
const BASE = 'https://displaycatalog.mp.microsoft.com/v7.0';

export const xbox: StoreAdapter = {
  id: 'xbox',
  name: 'Xbox',
  async search(query, country = 'ES') {
    try {
      const locale = `es-${country}`;
      // El autosuggest de Xbox busca por inicio de título: "witcher" no encuentra "The Witcher".
      // Se prueban variantes de la consulta en paralelo y se unen los resultados sin repetir.
      const variants = /^the\s/i.test(query) ? [query] : [query, `the ${query}`];
      const suggestions = await Promise.all(
        variants.map(async (q) => {
          const r = await storeFetch(
            `${BASE}/productFamilies/autosuggest?market=${country}&languages=${locale}&query=${encodeURIComponent(q)}&mediaType=games&productFamilyNames=Games`,
          );
          return r.ok ? r.json() : { Results: [] };
        }),
      );
      // Formato real verificado: { Results: [{ ProductFamilyName, Products: [{ ProductId, Type, Title }] }] }
      const ids: string[] = [
        ...new Set<string>(
          suggestions
            .flatMap((sug: any) => sug.Results ?? [])
            .flatMap((r: any) => r.Products ?? [])
            .filter((p: any) => p.Type === 'Game' && p.ProductId)
            .map((p: any) => p.ProductId as string),
        ),
      ].slice(0, 10);
      if (ids.length === 0) return [];

      const res = await storeFetch(
        `${BASE}/products?bigIds=${ids.join(',')}&market=${country}&languages=${locale}&MS-CV=DGU1mcuYo0WMMp+F.1`,
      );
      if (!res.ok) return [];
      const data = await res.json();
      return (data.Products ?? []).map((p: any): Offer => {
        const loc = p.LocalizedProperties?.[0];
        const price = p.DisplaySkuAvailabilities?.[0]?.Availabilities?.[0]?.OrderManagementData?.Price;
        const value = price?.ListPrice ?? price?.MSRP;
        const img = (loc?.Images ?? []).find((i: any) => i.ImagePurpose === 'Poster' || i.ImagePurpose === 'BoxArt');
        return {
          store: 'xbox',
          gameTitle: loc?.ProductTitle ?? '',
          storeGameId: p.ProductId,
          price: typeof value === 'number' && value > 0 ? value : null,
          currency: price?.CurrencyCode ?? 'EUR',
          url: `https://www.xbox.com/${locale.toLowerCase()}/games/store/-/${p.ProductId}`,
          imageUrl: img?.Uri ? (img.Uri.startsWith('//') ? `https:${img.Uri}` : img.Uri) : undefined,
          fetchedAt: new Date().toISOString(),
        };
      });
    } catch {
      return []; // una tienda caída no debe romper la comparación
    }
  },
};
