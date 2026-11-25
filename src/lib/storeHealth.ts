import { StoreError } from '../stores/errors';
import type { Offer, StoreId } from '../stores/types';

/** Resultado de una consulta a una tienda: ofertas o el error que lanzó. */
export interface QueryOutcome {
  query: string;
  offers?: Offer[];
  error?: unknown;
}

export interface StoreHealth {
  store: StoreId;
  ok: boolean;
  /** Motivo legible del fallo; vacío si ok. */
  reason: string;
  /** Ofertas con precio por consulta (para la tabla). */
  pricedByQuery: Record<string, number>;
}

const pricedCount = (offers: Offer[] | undefined): number => (offers ?? []).filter((o) => o.price != null).length;

/**
 * Una tienda falla si alguna consulta lanza StoreError de tipo parse o http (formato o
 * endpoint cambiado), o si NINGUNA consulta devuelve ofertas con precio.
 * Errores de red/timeout aislados no cuentan, salvo que dejen todas las consultas sin precio.
 */
export function evaluateStore(store: StoreId, outcomes: QueryOutcome[]): StoreHealth {
  const pricedByQuery: Record<string, number> = {};
  const reasons: string[] = [];
  for (const o of outcomes) {
    pricedByQuery[o.query] = pricedCount(o.offers);
    if (o.error instanceof StoreError && (o.error.kind === 'parse' || o.error.kind === 'http')) {
      reasons.push(`"${o.query}": ${o.error.message}`);
    }
  }
  if (outcomes.every((o) => pricedCount(o.offers) === 0)) {
    reasons.push('0 ofertas con precio en todas las consultas');
  }
  return { store, ok: reasons.length === 0, reason: reasons.join('; '), pricedByQuery };
}

/** Tabla de texto legible: una fila por tienda. */
export function formatReport(results: StoreHealth[], queries: string[]): string {
  const header = ['tienda', 'estado', ...queries];
  const rows = results.map((r) => [r.store, r.ok ? 'OK' : 'FALLO', ...queries.map((q) => String(r.pricedByQuery[q] ?? 0))]);
  const widths = header.map((_, i) => Math.max(...[header, ...rows].map((row) => row[i].length)));
  const line = (row: string[]) => row.map((c, i) => c.padEnd(widths[i])).join('  ').trimEnd();
  const out = [line(header), line(widths.map((w) => '-'.repeat(w))), ...rows.map(line)];
  for (const r of results) if (!r.ok) out.push(`  ${r.store}: ${r.reason}`);
  return out.join('\n');
}
