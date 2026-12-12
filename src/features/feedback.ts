export type FeedbackKind = 'comentario' | 'error' | 'mejora';
export const FEEDBACK_KINDS: { kind: FeedbackKind; label: string; hint: string }[] = [
  { kind: 'comentario', label: 'Comentario', hint: '¿Qué te parece la app?' },
  { kind: 'error', label: 'Error', hint: 'Cuéntanos qué falla y en qué pantalla.' },
  { kind: 'mejora', label: 'Mejora', hint: '¿Qué te gustaría que hiciera?' },
];
export const FEEDBACK_MIN = 5;
export const FEEDBACK_MAX = 1000;
export const CONTACT_MAX = 120;

/** Texto validado y recortado; null si no es enviable. */
export function cleanFeedback(message: string): string | null {
  const m = message.trim();
  return m.length >= FEEDBACK_MIN && m.length <= FEEDBACK_MAX ? m : null;
}

/** Resultado de `submit_feedback` → mensaje para la persona (null = enviado). */
export function feedbackError(result: string): string | null {
  if (result === 'ok') return null;
  if (result === 'rate') return 'Has enviado varios mensajes hoy. Prueba de nuevo mañana, ¡gracias!';
  if (result === 'invalid') return `Escribe entre ${FEEDBACK_MIN} y ${FEEDBACK_MAX} caracteres.`;
  return 'No se pudo enviar. Revisa tu conexión e inténtalo de nuevo.';
}
