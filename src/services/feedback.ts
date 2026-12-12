import { Platform } from 'react-native';
import Constants from 'expo-constants';
import { cleanFeedback, feedbackError, type FeedbackKind } from '../features/feedback';

const TIMEOUT_MS = 8000;

/**
 * Envía un comentario, error o mejora (función `submit_feedback` de Supabase, clave publishable).
 * Solo viaja el texto, el tipo, un contacto OPCIONAL que la persona escribe y «app» (versión y sistema, sin datos personales).
 * Devuelve null si se envió o el mensaje de error en español. Nunca lanza.
 */
export async function sendFeedback(kind: FeedbackKind, message: string, contact?: string): Promise<string | null> {
  const text = cleanFeedback(message);
  if (!text) return feedbackError('invalid');
  const base = process.env.EXPO_PUBLIC_SUPABASE_URL?.trim().replace(/\/+$/, '');
  const key = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY?.trim();
  if (!base || !key) return feedbackError('error');
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(`${base}/rest/v1/rpc/submit_feedback`, {
      method: 'POST',
      signal: ctrl.signal,
      headers: { apikey: key, Authorization: `Bearer ${key}`, 'content-type': 'application/json' },
      body: JSON.stringify({ p_kind: kind, p_message: text, p_contact: contact?.trim() || null, p_app: `${Constants.expoConfig?.version ?? '?'} ${Platform.OS}` }),
    });
    if (!res.ok) return feedbackError('error');
    const body: unknown = await res.json();
    return feedbackError(typeof body === 'string' ? body : 'error');
  } catch {
    return feedbackError('error');
  } finally {
    clearTimeout(timer);
  }
}
