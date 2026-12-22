import type { StoreFailure } from '../services/compare';

/** Resumen legible de las tiendas que no respondieron: titular y motivo(s). */
export function describeFailures(failed: StoreFailure[]): { summary: string; detail: string } | null {
  if (failed.length === 0) return null;
  const names = failed.map((f) => f.name).join(', ');
  const reasons = [...new Set(failed.map((f) => f.reason))];
  if (reasons.length === 1) return { summary: `No respondieron: ${names}`, detail: reasons[0] };
  return { summary: `No respondieron: ${names}`, detail: failed.map((f) => `${f.name}: ${f.reason.toLowerCase()}`).join('. ') };
}

/** Aviso de la ficha: «Steam no ha respondido y podría ser más barato.» null si han respondido todas. */
export function missingStoresText(failed: StoreFailure[]): string | null {
  const names = failed.map((f) => f.name);
  if (names.length === 0) return null;
  if (names.length === 1) return `${names[0]} no ha respondido y podría ser más barato.`;
  return `${names.slice(0, -1).join(', ')} y ${names[names.length - 1]} no han respondido y podrían ser más baratas.`;
}
