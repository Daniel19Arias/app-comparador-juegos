/** Crea una AbortError reconocible (name 'AbortError'). Compatible con Hermes, donde DOMException puede no existir. */
export function createAbortError(message = 'Cancelado'): Error {
  const e = new Error(message);
  e.name = 'AbortError';
  return e;
}

export function isAbortError(e: unknown): boolean {
  return typeof e === 'object' && e !== null && (e as { name?: unknown }).name === 'AbortError';
}

/** Combina señales a mano (AbortSignal.any no existe en todos los runtimes). Devuelve la señal y un `cleanup`. */
export function combineSignals(...signals: (AbortSignal | undefined)[]): { signal: AbortSignal; cleanup: () => void } {
  const controller = new AbortController();
  const active = signals.filter((s): s is AbortSignal => !!s);
  const onAbort = () => controller.abort();
  const cleanup = () => active.forEach((s) => s.removeEventListener('abort', onAbort));
  if (active.some((s) => s.aborted)) controller.abort();
  else active.forEach((s) => s.addEventListener('abort', onAbort, { once: true }));
  return { signal: controller.signal, cleanup };
}
