import { DEFAULT_DEAL_QUERY, listDeals } from './dealList';
import type { Deal } from './deals';
import { madridDayDiff } from '../lib/tz';
import type { FreeGame } from './freeGames';

export interface HomeStat { label: string; value: string; hot?: boolean }


/** ¿Termina hoy o mañana? (para la etiqueta de urgencia de «Gratis esta semana»). */
export function endingSoonLabel(endsAt: number | null, now: number): string | null {
  if (endsAt == null || endsAt <= now) return null;
  const days = madridDayDiff(endsAt, now);
  if (days <= 0) return 'Termina hoy';
  if (days === 1) return 'Termina mañana';
  return null;
}

/**
 * Cifras reales de la portada (solo con datos que tenemos): ofertas activas, las de 50 % o más, el mayor descuento
 * y los gratis que terminan pronto. Sin datos suficientes devuelve [] y la franja no se pinta.
 */
export function homeStats(deals: Deal[] | null | undefined, free: FreeGame[], now: number): HomeStat[] {
  const out: HomeStat[] = [];
  if (deals) deals = listDeals(deals, DEFAULT_DEAL_QUERY); // se cuentan los mismos juegos que enseña «Ofertas»
  if (deals && deals.length > 0) {
    out.push({ label: 'Ofertas activas', value: String(deals.length) });
    const big = deals.filter((d) => d.discountPct >= 50).length;
    if (big > 0) out.push({ label: 'Con -50 % o más', value: String(big) });
    out.push({ label: 'Mayor descuento', value: `-${Math.max(...deals.map((d) => d.discountPct))}%` });
  }
  if (free.length > 0) {
    out.push({ label: 'Gratis ahora', value: String(free.length) });
    const soon = free.filter((g) => endingSoonLabel(g.endsAt, now) != null).length;
    if (soon > 0) out.push({ label: 'Terminan hoy o mañana', value: String(soon), hot: true });
  }
  return out.slice(0, 4);
}
