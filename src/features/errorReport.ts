/** Informe de fallos de la app móvil (lógica pura; el envío está en services/errorReport). */

export const MAX_REPORTS_PER_SESSION = 5;

export type ErrorInfo = { message: string; stack: string };

/**
 * Recorta y limpia un error antes de enviarlo: sin cadenas de consulta (`?x=…`), con rutas de archivo reducidas
 * al nombre y con topes de longitud. No incluye datos del usuario (el código nunca los pone en un mensaje de error).
 */
export function sanitizeError(error: unknown): ErrorInfo {
  const e = error as { message?: unknown; stack?: unknown } | null | undefined;
  const clean = (s: string) => s.replace(/\?[^\s)"']*/g, '').replace(/(?:file:\/\/)?\/(?:[\w.@-]+\/)+([\w.@-]+)/g, '$1');
  const message = clean(typeof e?.message === 'string' ? e.message : String(error ?? 'error desconocido')).slice(0, 300);
  const stack = clean(typeof e?.stack === 'string' ? e.stack : '').split('\n').slice(0, 8).join('\n').slice(0, 1200);
  return { message: message || 'error desconocido', stack };
}

/** ¿Se envía este fallo? Cada mensaje una vez por sesión y como máximo `MAX_REPORTS_PER_SESSION`. */
export function shouldReport(message: string, seen: ReadonlySet<string>): boolean {
  return seen.size < MAX_REPORTS_PER_SESSION && !seen.has(message);
}
