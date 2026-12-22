/**
 * Lo que se pide en la cabecera de la página, antes de que cargue la aplicación (ver `features/earlyData.ts`).
 * Se usa una sola vez y solo si es reciente: después, cada lectura pide datos frescos.
 */
export interface Early {
  url: string;
  at: number;
  /** Filas de la respuesta; null si falló. */
  body: Promise<unknown>;
}

const MAX_AGE_MS = 15_000;

export function takeEarly(url: string, now = Date.now()): Promise<unknown> | null {
  const holder = globalThis as { __early?: Early | null };
  const early = holder.__early;
  if (!early || early.url !== url) return null;
  holder.__early = null;
  return now - early.at < MAX_AGE_MS ? early.body : null;
}
