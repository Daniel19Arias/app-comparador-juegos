import type { GameResult } from '../services/grouping';
import { gameUrl, PUBLIC_BASE_URL } from './share';

/** JSON seguro dentro de una etiqueta <script>: un título con «</script>» no la puede cerrar. */
const safe = (v: unknown): string => JSON.stringify(v).replace(/</g, '\\u003c');

/**
 * Datos estructurados de una ficha con los precios que se ven en pantalla: ruta y `Product` con `AggregateOffer` (lo previsto para webs
 * que comparan y no venden). Solo la moneda de la mejor oferta y precios mayores que 0; sin ellos, solo la ruta. Nada de valoraciones,
 * disponibilidad ni fechas de fin: no las sabemos.
 */
export function gameJsonLd(game: Pick<GameResult, 'key' | 'title' | 'offers' | 'best'>): string {
  const url = gameUrl(game.key);
  const crumbs = {
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Inicio', item: `${PUBLIC_BASE_URL}/` },
      { '@type': 'ListItem', position: 2, name: 'Todos los juegos', item: `${PUBLIC_BASE_URL}/juegos` },
      { '@type': 'ListItem', position: 3, name: game.title, item: url },
    ],
  };
  const currency = game.best?.currency;
  const prices = game.offers.filter((o) => o.currency === currency && o.price != null && o.price > 0).map((o) => o.price as number);
  const product = prices.length > 0
    ? [{ '@type': 'Product', name: game.title, url, offers: { '@type': 'AggregateOffer', priceCurrency: currency, lowPrice: Math.min(...prices).toFixed(2), highPrice: Math.max(...prices).toFixed(2), offerCount: prices.length } }]
    : [];
  return safe({ '@context': 'https://schema.org', '@graph': [crumbs, ...product] });
}
