import type { Offer } from '../stores/types';
import { formatMoney } from './money';
import { bestOffers, storeNames } from './ties';
import { shortDate } from './freshness';
import type { HistoryStats } from './priceHistory';

export interface FaqItem { q: string; a: string }

/**
 * Preguntas frecuentes de una ficha, escritas SOLO con datos reales de la página (ofertas vivas e historial propio).
 * Lo que no se sabe no se afirma: sin historial no hay «mínimo», sin precio normal no hay «descuento».
 * `since` = fecha del primer punto del historial (ms): desde cuándo registramos este juego.
 */
export function gameFaq(title: string, offers: Offer[], best: Offer | null, stats: HistoryStats | null, currency: string | null, since: number | null): FaqItem[] {
  const out: FaqItem[] = [];
  const priced = offers.filter((o) => o.price != null);
  if (best && best.price != null) {
    const tied = bestOffers(offers, best);
    const others = priced.filter((o) => !tied.includes(o) && o.currency === best.currency && (o.price as number) > (best.price as number));
    const next = others.length > 0 ? Math.min(...others.map((o) => o.price as number)) : null;
    const gap = next != null ? ` (la siguiente tienda cobra ${formatMoney(next, best.currency)})` : '';
    out.push({ q: `¿Dónde está más barato ${title}?`, a: `Ahora mismo, en ${storeNames(tied.map((o) => o.store))}${tied.length > 1 ? ', al mismo precio:' : ' por'} ${formatMoney(best.price, best.currency)}${gap}. Comparamos ${priced.length} ${priced.length === 1 ? 'tienda' : 'tiendas'} con este juego; el precio que vale es el de la tienda al comprar.` });
    // Con empate, la rebaja puede estar solo en alguna de las tiendas: se nombran las que comparten ese precio normal.
    const regular = Math.max(0, ...tied.map((o) => o.regularPrice ?? 0));
    if (regular > best.price) {
      const sellers = tied.filter((o) => o.regularPrice === regular).map((o) => o.store);
      const pct = Math.round(((regular - best.price) / regular) * 100);
      out.push({ q: `¿${title} está en oferta?`, a: `Sí: ${storeNames(sellers)} lo ${sellers.length > 1 ? 'venden' : 'vende'} un ${pct} % por debajo de su precio normal (${formatMoney(regular, best.currency)}).` });
    } else {
      out.push({ q: `¿${title} está en oferta?`, a: 'No hemos detectado ningún descuento ahora mismo: las tiendas no informan de un precio normal más alto.' });
    }
  }
  if (stats && currency) {
    const sinceTxt = since != null ? ` Registramos sus precios desde el ${shortDate(since)}.` : '';
    out.push({ q: `¿Cuál es el precio más bajo de ${title}?`, a: `El mínimo que hemos registrado es ${formatMoney(stats.lowest, currency)} (${shortDate(stats.lowestAt)}).${sinceTxt} Puede haber costado menos antes de que empezáramos a seguirlo.` });
  } else {
    out.push({ q: `¿Cuál es el precio más bajo de ${title}?`, a: 'Todavía no tenemos historial suficiente de este juego para decirlo. Guardamos un punto cada vez que cambia el precio, solo de los juegos que seguimos.' });
  }
  return out;
}
